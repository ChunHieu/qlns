import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { listWorkHistory, createWorkHistory, updateWorkHistory, deleteWorkHistory, type WorkHistory, type UpsertWorkHistory } from '../lib/workHistoryApi'
import { listContracts } from '../lib/contractsApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { getEmployee } from '../lib/employeesApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { useConfirm } from '../components/confirm'

function localDateValue(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function WorkHistoryPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const paramEmployeeId = searchParams.get('employeeId')
  const focus = searchParams.get('focus')

  const [employeeId, setEmployeeId] = useState<number | null>(paramEmployeeId ? Number(paramEmployeeId) : null)
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: WorkHistory[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })
  const [lookups, setLookups] = useState<{ nhanvien: LookupItem[]; chucvu: LookupItem[]; phongban: LookupItem[] }>({
    nhanvien: [],
    chucvu: [],
    phongban: [],
  })

  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const contractLookupRequest = useRef(0)
  const [editing, setEditing] = useState<WorkHistory | null>(null)
  const [form, setForm] = useState<Partial<WorkHistory>>({
    tuNgay: localDateValue(),
    diaDiem: '',
    moTa: '',
  })

  const loadLookups = useCallback(async () => {
    try {
      const [nv, cv, pb] = await Promise.all([getLookup('nhanvien'), getLookup('chucvu'), getLookup('phongban')])
      setLookups({ nhanvien: nv, chucvu: cv, phongban: pb })
    } catch (err: any) {
      const msg = String(err?.response?.data?.message ?? err?.message ?? 'Không thể tải danh mục')
      toast.error('Lỗi', msg)
    }
  }, [toast])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listWorkHistory({
        employeeId: employeeId || undefined,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (err: any) {
      const msg = String(err?.response?.data?.message ?? err?.message ?? 'Không thể tải danh sách quá trình công tác')
      toast.error('Lỗi', msg)
    } finally {
      setLoading(false)
    }
  }, [employeeId, page, size, toast])

  useEffect(() => {
    void loadLookups()
  }, [loadLookups])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])
  const nvMap = useMemo(() => new Map(lookups.nhanvien.map((x) => [x.id, x.name])), [lookups.nhanvien])
  const cvMap = useMemo(() => new Map(lookups.chucvu.map((x) => [x.id, x.name])), [lookups.chucvu])
  const pbMap = useMemo(() => new Map(lookups.phongban.map((x) => [x.id, x.name])), [lookups.phongban])
  const focusMessage = useMemo(() => {
    if (focus === 'missing-contract-sync') {
      return 'Đang rà các trường hợp hợp đồng đã hoàn thành nhưng chưa đồng bộ đủ quá trình công tác.'
    }
    return ''
  }, [focus])

  async function fillContractEndDate(nhanVienId?: number, tuNgay?: string) {
    const requestId = ++contractLookupRequest.current
    if (!nhanVienId || !tuNgay) {
      setForm((current) => ({ ...current, denNgay: null }))
      return
    }
    try {
      const contracts = await listContracts({ employeeId: nhanVienId, page: 0, size: 100 })
      if (requestId !== contractLookupRequest.current) return

      const matchingContract = contracts.content
        .filter((contract) => {
          const start = contract.ngayVaoLam.slice(0, 10)
          const end = contract.ngayKetThuc.slice(0, 10)
          return start <= tuNgay && tuNgay <= end
        })
        .sort((a, b) => a.ngayKetThuc.localeCompare(b.ngayKetThuc))[0]

      setForm((current) => ({
        ...current,
        denNgay: matchingContract ? matchingContract.ngayKetThuc.slice(0, 10) : null,
      }))
      if (!matchingContract) {
        toast.info(
          'Không có hợp đồng phù hợp',
          'Nhân viên không có hợp đồng bao phủ ngày bắt đầu đã chọn.',
        )
      }
    } catch (err: any) {
      if (requestId !== contractLookupRequest.current) return
      const msg = String(err?.response?.data?.message ?? err?.message ?? 'Không thể tải thông tin hợp đồng')
      toast.error('Không thể xác định ngày hết hạn hợp đồng', msg)
    }
  }

  function startCreate() {
    setEditing(null)
    const tuNgay = localDateValue()
    const nhanVienId = employeeId || undefined
    setForm({ tuNgay, nhanVienId, diaDiem: '', moTa: '' })
    setOpen(true)
    void fillContractEndDate(nhanVienId, tuNgay)
  }

  function startEdit(row: WorkHistory) {
    setEditing(row)
    setForm({
      nhanVienId: row.nhanVienId,
      chucVuId: row.chucVuId,
      phongBanId: row.phongBanId,
      tuNgay: row.tuNgay.slice(0, 10),
      denNgay: row.denNgay ? row.denNgay.slice(0, 10) : null,
      diaDiem: row.diaDiem,
      moTa: row.moTa ?? '',
    })
    setOpen(true)
  }

  async function onSave() {
    const diaDiem = String(form.diaDiem ?? '').trim()
    const moTa = String(form.moTa ?? '').trim()
    if (!form.nhanVienId || !form.chucVuId || !form.phongBanId || !form.tuNgay || !form.denNgay || !diaDiem) {
      toast.error('Lỗi', 'Vui lòng điền đầy đủ các trường bắt buộc')
      return
    }
    if (form.denNgay && form.denNgay < form.tuNgay) {
      toast.error('Lỗi', 'Đến ngày phải lớn hơn hoặc bằng Từ ngày')
      return
    }

    let syncEmployeeCurrentPosition = false
    const today = localDateValue()
    const effectiveNow = form.tuNgay <= today && (!form.denNgay || form.denNgay >= today)
    if (effectiveNow) {
      try {
        const employee = await getEmployee(form.nhanVienId)
        const positionChanged = employee.chucVuId !== form.chucVuId
        const departmentChanged = employee.phongBanId !== form.phongBanId
        if (positionChanged || departmentChanged) {
          const currentPosition = cvMap.get(employee.chucVuId) ?? `ID ${employee.chucVuId}`
          const nextPosition = cvMap.get(form.chucVuId) ?? `ID ${form.chucVuId}`
          const currentDepartment = pbMap.get(employee.phongBanId) ?? `ID ${employee.phongBanId}`
          const nextDepartment = pbMap.get(form.phongBanId) ?? `ID ${form.phongBanId}`
          const accepted = await confirm({
            title: 'Đồng bộ hồ sơ nhân viên?',
            message:
              `Quá trình công tác này đang có hiệu lực hiện tại.\n` +
              `Chức vụ: ${currentPosition} → ${nextPosition}.\n` +
              `Phòng ban: ${currentDepartment} → ${nextDepartment}.\n` +
              'Bạn có muốn cập nhật phòng ban và chức vụ trong bảng nhân viên không?',
            confirmText: 'Đồng ý thay đổi',
            cancelText: 'Nhập lại',
            tone: 'primary',
          })
          if (!accepted) {
            toast.info('Chưa lưu dữ liệu', 'Vui lòng chọn lại phòng ban và chức vụ cho đúng với hồ sơ nhân viên.')
            return
          }
          syncEmployeeCurrentPosition = true
        }
      } catch (err: any) {
        const msg = String(err?.response?.data?.message ?? err?.message ?? 'Không thể kiểm tra hồ sơ nhân viên')
        toast.error('Không thể lưu', msg)
        return
      }
    }

    setSaving(true)
    try {
      const payload: UpsertWorkHistory = {
        nhanVienId: form.nhanVienId,
        chucVuId: form.chucVuId,
        phongBanId: form.phongBanId,
        tuNgay: form.tuNgay + 'T00:00:00',
        denNgay: form.denNgay ? form.denNgay + 'T00:00:00' : null,
        diaDiem,
        moTa: moTa || null,
        syncEmployeeCurrentPosition,
      }
      if (editing) await updateWorkHistory(editing.id, payload)
      else await createWorkHistory(payload)
      toast.success(
        'Thành công',
        syncEmployeeCurrentPosition
          ? `Đã ${editing ? 'cập nhật' : 'thêm'} quá trình công tác và đồng bộ hồ sơ nhân viên.`
          : `Đã ${editing ? 'cập nhật' : 'thêm'} quá trình công tác.`,
      )
      setOpen(false)
      setEditing(null)
      setForm({ tuNgay: localDateValue(), diaDiem: '', moTa: '' })
      await loadData()
    } catch (err: any) {
      const msg = String(err?.response?.data?.message ?? err?.message ?? 'Không thể lưu dữ liệu')
      toast.error('Lỗi', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    const ok = await confirm({
      title: 'Xóa quá trình công tác?',
      message: 'Bản ghi quá trình công tác này sẽ bị xóa khỏi lịch sử nhân viên.',
      confirmText: 'Xóa',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteWorkHistory(id)
      toast.success('Đã xóa', 'Bản ghi đã được loại bỏ')
      await loadData()
    } catch (err: any) {
      const msg = String(err?.response?.data?.message ?? err?.message ?? 'Không thể xóa')
      toast.error('Lỗi', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Quá trình công tác</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Theo dõi lịch sử luân chuyển và bổ nhiệm chức vụ của nhân viên.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={() => navigate('/hrm/employees')} title="Quay lại danh sách nhân viên">
            ← Quay lại danh sách nhân viên
          </button>
          <button
            className="btn btnPrimary"
            onClick={startCreate}
          >
            Thêm bản ghi
          </button>
        </div>
      </div>

      {focusMessage ? (
        <div
          className="card"
          style={{
            padding: 16,
            borderRadius: 16,
            border: '1px solid rgba(110,231,255,.16)',
            background: 'rgba(110,231,255,.04)',
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: 4 }}>Đang mở theo ngữ cảnh dashboard</div>
          <div className="muted" style={{ fontSize: 13 }}>{focusMessage}</div>
        </div>
      ) : null}

      <div className="card" style={{ padding: 20 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
          <div className="row" style={{ gap: 12, flexWrap: 'wrap', flex: '1 1 320px' }}>
            <div style={{ width: 320 }}>
              <Combobox
                items={lookups.nhanvien}
                valueId={employeeId}
                onChange={(id) => {
                  setEmployeeId(id)
                  setPage(0)
                  if (id) setSearchParams(focus ? { employeeId: String(id), focus } : { employeeId: String(id) })
                  else setSearchParams(focus ? { focus } : {})
                }}
                placeholder="Lọc theo nhân viên..."
              />
            </div>
            {employeeId ? (
              <button
                className="btn"
                onClick={() => {
                  setEmployeeId(null)
                  setPage(0)
                  setSearchParams(focus ? { focus } : {})
                }}
              >
                Xem tất cả
              </button>
            ) : null}
            <span className="pill">Tổng: {data.totalElements}</span>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" disabled={!canPrev || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Trước
            </button>
            <div className="muted" style={{ fontSize: 13, minWidth: 80, textAlign: 'center' }}>
              Trang {page + 1}/{Math.max(data.totalPages, 1)}
            </div>
            <button className="btn" disabled={!canNext || loading} onClick={() => setPage((p) => (canNext ? p + 1 : p))}>
              Sau
            </button>
          </div>
        </div>

        <div style={{ overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Chức vụ / Phòng ban</th>
                <th>Thời gian</th>
                <th>Địa điểm</th>
                <th>Nội dung</th>
                <th style={{ width: 180 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Đang tải...
                  </td>
                </tr>
              ) : data.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Không có dữ liệu quá trình công tác
                  </td>
                </tr>
              ) : (
                data.content.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <div style={{ fontWeight: 800 }}>{nvMap.get(h.nhanVienId) || h.nhanVienId}</div>
                    </td>
                    <td>
                      <div className="pill" style={{ background: 'rgba(110,231,255,0.1)', color: 'var(--primary)' }}>
                        {cvMap.get(h.chucVuId) || h.chucVuId}
                      </div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                        {pbMap.get(h.phongBanId) || h.phongBanId}
                      </div>
                    </td>
                    <td>
                      <div>Từ: {new Date(h.tuNgay).toLocaleDateString('vi-VN')}</div>
                      {h.denNgay ? <div>Đến: {new Date(h.denNgay).toLocaleDateString('vi-VN')}</div> : null}
                    </td>
                    <td style={{ fontWeight: 600 }}>{h.diaDiem}</td>
                    <td style={{ fontSize: 13, maxWidth: 200 }}>{h.moTa}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                        <button className="btn" onClick={() => startEdit(h)}>Sửa</button>
                        <button className="btn" onClick={() => onDelete(h.id)} style={{ color: '#fb7185' }}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open ? (
        <div className="modalOverlay" onMouseDown={() => { if (!saving) { setOpen(false); setEditing(null) } }}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 20 }}>
              {editing ? 'Cập nhật quá trình công tác' : 'Thêm quá trình công tác'}
            </div>
            <div className="stack12">
              <div className="stack8">
                <label className="muted" style={{ fontSize: 12 }}>
                  Nhân viên
                </label>
                <Combobox
                  items={lookups.nhanvien}
                  valueId={form.nhanVienId || null}
                  onChange={(id) => {
                    const nhanVienId = id || undefined
                    setForm((current) => ({ ...current, nhanVienId }))
                    void fillContractEndDate(nhanVienId, form.tuNgay)
                  }}
                  placeholder="Chọn nhân viên..."
                />
              </div>
              <div className="row" style={{ gap: 12 }}>
                <div className="stack8" style={{ flex: 1 }}>
                  <label className="muted" style={{ fontSize: 12 }}>
                    Chức vụ
                  </label>
                  <Combobox
                    items={lookups.chucvu}
                    valueId={form.chucVuId || null}
                    onChange={(id) => setForm((s) => ({ ...s, chucVuId: id || undefined }))}
                    placeholder="Chọn chức vụ..."
                  />
                </div>
                <div className="stack8" style={{ flex: 1 }}>
                  <label className="muted" style={{ fontSize: 12 }}>
                    Phòng ban
                  </label>
                  <Combobox
                    items={lookups.phongban}
                    valueId={form.phongBanId || null}
                    onChange={(id) => setForm((s) => ({ ...s, phongBanId: id || undefined }))}
                    placeholder="Chọn phòng ban..."
                  />
                </div>
              </div>
              <div className="row" style={{ gap: 12 }}>
                <div className="stack8" style={{ flex: 1 }}>
                  <label className="muted" style={{ fontSize: 12 }}>
                    Từ ngày
                  </label>
                  <input
                    type="date"
                    className="input"
                    value={form.tuNgay || ''}
                    onChange={(e) => {
                      const tuNgay = e.target.value
                      setForm((current) => ({ ...current, tuNgay }))
                      void fillContractEndDate(form.nhanVienId, tuNgay)
                    }}
                  />
                </div>
                <div className="stack8" style={{ flex: 1 }}>
                  <label className="muted" style={{ fontSize: 12 }}>
                    Đến ngày (theo hợp đồng)
                  </label>
                  <input
                    type="date"
                    className="input"
                    value={form.denNgay || ''}
                    onChange={(e) => setForm((s) => ({ ...s, denNgay: e.target.value }))}
                  />
                </div>
              </div>
              <div className="stack8">
                <label className="muted" style={{ fontSize: 12 }}>
                  Địa điểm làm việc
                </label>
                <input
                  className="input"
                  value={String(form.diaDiem ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, diaDiem: e.target.value }))}
                  placeholder="Ví dụ: Trụ sở chính, Chi nhánh HCM..."
                />
              </div>
              <div className="stack8">
                <label className="muted" style={{ fontSize: 12 }}>
                  Mô tả chi tiết
                </label>
                <textarea
                  className="input"
                  rows={3}
                  value={String(form.moTa ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, moTa: e.target.value }))}
                  placeholder="Nội dung công việc, thành tích..."
                />
              </div>
            </div>
            <div className="row" style={{ gap: 12, marginTop: 24, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => { setOpen(false); setEditing(null) }} disabled={saving}>
                Hủy
              </button>
              <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                {saving ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Lưu lại'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

