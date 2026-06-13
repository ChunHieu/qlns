import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { BusinessTrip, UpsertBusinessTrip } from '../lib/businessTripsApi'
import {
  createBusinessTrip,
  deleteBusinessTrip,
  listBusinessTrips,
  updateBusinessTrip,
  updateBusinessTripStatus,
} from '../lib/businessTripsApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { exportToExcel } from '../lib/excelExport'

function toDateInput(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
}

function fromDateInput(value: string): string {
  if (!value) return ''
  return `${value}T00:00:00`
}

function toDisplayDate(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
}

function getTripDurationText(trip: BusinessTrip): string {
  const start = new Date(trip.ngayBatDau)
  const end = new Date(trip.ngayKetThuc)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '-'
  const hours = Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60)))
  if (hours < 24) return `${hours} giờ`
  const days = Math.round(hours / 24)
  return `${days} ngày`
}

const emptyForm: UpsertBusinessTrip = {
  nhanVienId: 0,
  ngayBatDau: '',
  ngayKetThuc: '',
  diaDiem: '',
  mucDich: '',
  trangThai: false,
}

function toLocalInputValue(date: Date): string {
  const tz = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - tz).toISOString().slice(0, 10)
}

function buildDefaultTripForm(): UpsertBusinessTrip {
  const now = new Date()
  const end = new Date(now)
  end.setDate(end.getDate() + 1)
  return {
    nhanVienId: 0,
    ngayBatDau: `${toLocalInputValue(now)}:00`,
    ngayKetThuc: `${toLocalInputValue(end)}:00`,
    diaDiem: '',
    mucDich: '',
    trangThai: false,
  }
}

function explainBusinessTripError(message: string) {
  if (message.includes('Nhan vien chua co qua trinh cong tac hieu luc vao ngay')) {
    return 'Lịch công tác chỉ được tạo trong khoảng thời gian nhân viên có quá trình công tác hiệu lực.'
  }
  if (message.includes('Nhan vien chua co qua trinh cong tac hieu luc trong thang')) {
    return 'Nhân viên chưa có giai đoạn công tác hiệu lực trong tháng này.'
  }
  return message
}

export function BusinessTripsPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: BusinessTrip[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [employees, setEmployees] = useState<LookupItem[]>([])
  const employeeNameById = useMemo(() => new Map(employees.map((x) => [x.id, x.name])), [employees])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BusinessTrip | null>(null)
  const [detailTrip, setDetailTrip] = useState<BusinessTrip | null>(null)
  const [form, setForm] = useState<UpsertBusinessTrip>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const st = status === '' ? undefined : status === 'true'
      const res = await listBusinessTrips({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        status: st,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      toast.error('Tải danh sách thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, employeeId, status, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    ;(async () => {
      try {
        setEmployees(await getLookup('nhanvien'))
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách nhân viên')
        toast.error('Tải dữ liệu chọn thất bại', msg)
      }
    })()
  }, [toast])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  async function handleExportAll() {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const st = status === '' ? undefined : status === 'true'
      const params = {
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        status: st,
        size: 500,
      }
      const first = await listBusinessTrips({ ...params, page: 0 })
      const rows = [...first.content]
      for (let nextPage = 1; nextPage < first.totalPages; nextPage += 1) {
        const next = await listBusinessTrips({ ...params, page: nextPage })
        rows.push(...next.content)
      }
      if (rows.length === 0) {
        toast.info('Thong bao', 'Khong co du lieu de xuat.')
        return
      }
      const exportData = rows.map((b) => ({
        ID: b.id,
        Ma: b.maCongTac,
        'Nhan vien': employeeNameById.get(b.nhanVienId) || `ID: ${b.nhanVienId}`,
        'Bat dau': b.ngayBatDau,
        'Ket thuc': b.ngayKetThuc,
        'Dia diem': b.diaDiem,
        'Muc dich': b.mucDich,
        'Trang thai': b.trangThai ? 'Da hoan thanh' : 'Chua hoan thanh',
      }))
      exportToExcel(exportData, `Lich_Cong_Tac_HRM_${new Date().getTime()}`, 'LichCongTac')
      toast.success('Xuat Excel thanh cong', `Da xuat ${rows.length} lich cong tac.`)
    } catch (e: any) {
      toast.error('Xuat Excel that bai', String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc toan bo du lieu'))
    } finally {
      setLoading(false)
    }
  }

  function startCreate() {
    setEditing(null)
    setForm(buildDefaultTripForm())
    setOpen(true)
  }

  function startEdit(b: BusinessTrip) {
    setEditing(b)
    setForm({
      nhanVienId: b.nhanVienId,
      ngayBatDau: b.ngayBatDau,
      ngayKetThuc: b.ngayKetThuc,
      diaDiem: b.diaDiem,
      mucDich: b.mucDich,
      trangThai: Boolean(b.trangThai),
    })
    setOpen(true)
  }

  function openDetail(b: BusinessTrip) {
    setDetailTrip(b)
  }

  function handleExport() {
    void handleExportAll()
    return
    if (data.content.length === 0) {
      toast.info('Thông báo', 'Không có dữ liệu để xuất.')
      return
    }
    const exportData = data.content.map((b) => ({
      ID: b.id,
      Mã: b.maCongTac,
      'Nhân viên': employeeNameById.get(b.nhanVienId) || `ID: ${b.nhanVienId}`,
      'Bắt đầu': b.ngayBatDau,
      'Kết thúc': b.ngayKetThuc,
      'Địa điểm': b.diaDiem,
      'Mục đích': b.mucDich,
      'Trạng thái': b.trangThai ? 'Đã hoàn thành' : 'Chưa hoàn thành',
    }))
    exportToExcel(exportData, `Lich_Cong_Tac_HRM_${new Date().getTime()}`, 'LichCongTac')
    toast.success('Thành công', 'File Excel đã được tải xuống.')
  }

  async function onSave() {
    const start = fromDateInput(form.ngayBatDau)
    const end = fromDateInput(form.ngayKetThuc)
    const diaDiem = String(form.diaDiem ?? '').trim()
    const mucDich = String(form.mucDich ?? '').trim()

    if (!form.nhanVienId || form.nhanVienId <= 0) {
      toast.error('Lưu thất bại', 'Vui lòng chọn nhân viên')
      return
    }
    if (!start || !end) {
      toast.error('Lưu thất bại', 'Vui lòng nhập đủ ngày bắt đầu và ngày kết thúc')
      return
    }
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      toast.error('Lưu thất bại', 'Ngày kết thúc phải sau ngày bắt đầu')
      return
    }
    if (!diaDiem) {
      toast.error('Lưu thất bại', 'Vui lòng nhập địa điểm')
      return
    }
    if (!mucDich) {
      toast.error('Lưu thất bại', 'Vui lòng nhập mục đích')
      return
    }

    setSaving(true)
    try {
      const payload: UpsertBusinessTrip = {
        ...form,
        ngayBatDau: start,
        ngayKetThuc: end,
        diaDiem,
        mucDich,
        trangThai: Boolean(form.trangThai),
      }
      if (editing) {
        const onlyStatusChanged =
          editing.trangThai !== payload.trangThai &&
          editing.nhanVienId === payload.nhanVienId &&
          new Date(editing.ngayBatDau).getTime() === new Date(payload.ngayBatDau).getTime() &&
          new Date(editing.ngayKetThuc).getTime() === new Date(payload.ngayKetThuc).getTime() &&
          editing.diaDiem.trim() === payload.diaDiem &&
          editing.mucDich.trim() === payload.mucDich

        if (onlyStatusChanged) {
          await updateBusinessTripStatus(editing.id, payload.trangThai)
        } else {
          await updateBusinessTrip(editing.id, payload)
        }
        toast.success('Cập nhật thành công', 'Lịch công tác đã được cập nhật.')
      } else {
        await createBusinessTrip(payload)
        toast.success('Thêm thành công', 'Lịch công tác mới đã được tạo.')
      }
      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = explainBusinessTripError(String(e?.response?.data?.message ?? e?.message ?? 'Lưu thất bại'))
      toast.error('Lưu thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    if (!confirm('Xoá lịch công tác này?')) return
    try {
      await deleteBusinessTrip(id)
      toast.success('Đã xoá', 'Lịch công tác đã được xoá.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xoá thất bại')
      toast.error('Xoá thất bại', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Lịch công tác</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý lịch công tác theo nhân viên.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={() => navigate('/hrm/employees')} title="Quay lại danh sách nhân viên">
            ← Quay lại danh sách nhân viên
          </button>
          <button className="btn" onClick={handleExport} title="Xuất toàn bộ dữ liệu theo bộ lọc hiện tại ra Excel">
            Xuất Excel
          </button>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm lịch công tác
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 720px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo mã / địa điểm / mục đích..."
              style={{ maxWidth: 420 }}
            />
            <div style={{ width: 260 }}>
              <Combobox
                items={employees}
                valueId={employeeId ? Number(employeeId) : null}
                onChange={(v) => {
                  setEmployeeId(v ? String(v) : '')
                  setPage(0)
                }}
                placeholder="Lọc theo nhân viên..."
                emptyText="Không tìm thấy nhân viên"
              />
            </div>
            <select
              className="input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(0)
              }}
              style={{ maxWidth: 200 }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="false">Chưa hoàn thành</option>
              <option value="true">Đã hoàn thành</option>
            </select>
            <span className="pill">Tổng: {data.totalElements}</span>
          </div>
          <div className="row">
            <button className="btn" disabled={!canPrev || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Trước
            </button>
            <div className="muted" style={{ fontSize: 13 }}>
              Trang {page + 1}/{Math.max(data.totalPages, 1)}
            </div>
            <button className="btn" disabled={!canNext || loading} onClick={() => setPage((p) => (canNext ? p + 1 : p))}>
              Sau
            </button>
          </div>
        </div>

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <colgroup>
              <col style={{ width: '15%' }} />
              <col style={{ width: '24%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '22%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Mã</th>
                <th>Nhân viên</th>
                <th>Bắt đầu</th>
                <th>Kết thúc</th>
                <th>Trạng thái</th>
                <th style={{ width: 220 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((b) => (
                  <tr key={b.id}>
                    <td title={b.maCongTac}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom', fontWeight: 900 }}>
                        {b.maCongTac}
                      </span>
                    </td>
                    <td>
                      {employeeNameById.get(b.nhanVienId) ? (
                        <>
                          <span
                            style={{
                              fontWeight: 800,
                              cursor: 'pointer',
                              color: 'var(--primary)',
                              textDecoration: 'underline',
                              textUnderlineOffset: '4px',
                              textDecorationColor: 'rgba(110, 231, 255, 0.3)',
                              whiteSpace: 'nowrap',
                              display: 'inline-block',
                              maxWidth: '100%',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              verticalAlign: 'bottom',
                            }}
                            onClick={() => {
                              setEmployeeId(String(b.nhanVienId))
                              setPage(0)
                            }}
                            title={`Xem tất cả lịch công tác của ${employeeNameById.get(b.nhanVienId)}`}
                          >
                            {employeeNameById.get(b.nhanVienId)}
                          </span>
                          <span className="muted"> (ID: {b.nhanVienId})</span>
                        </>
                      ) : (
                        <span
                          style={{ cursor: 'pointer', color: 'var(--primary)' }}
                          onClick={() => {
                            setEmployeeId(String(b.nhanVienId))
                            setPage(0)
                          }}
                        >
                          {b.nhanVienId}
                        </span>
                      )}
                    </td>
                    <td title={toDisplayDate(b.ngayBatDau)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {toDisplayDate(b.ngayBatDau)}
                      </span>
                    </td>
                    <td title={toDisplayDate(b.ngayKetThuc)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {toDisplayDate(b.ngayKetThuc)}
                      </span>
                    </td>
                    <td>{b.trangThai ? 'Đã hoàn thành' : 'Chưa hoàn thành'}</td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => openDetail(b)}>
                          Chi tiết
                        </button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => startEdit(b)}>
                          Sửa
                        </button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => onDelete(b.id)}>
                          Xoá
                        </button>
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
        <div className="modalOverlay" onMouseDown={() => !saving && setOpen(false)}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật lịch công tác' : 'Thêm lịch công tác'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </div>

            <div className="stack12" style={{ maxWidth: 920 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 420px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Nhân viên
                  </label>
                  <Combobox
                    items={employees}
                    valueId={form.nhanVienId || null}
                    onChange={(v) => setForm((s) => ({ ...s, nhanVienId: v ?? 0 }))}
                    placeholder="Gõ tên nhân viên để tìm..."
                    emptyText="Không tìm thấy nhân viên"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Trạng thái
                  </label>
                  <select
                    className="input"
                    value={form.trangThai ? 'true' : 'false'}
                    onChange={(e) => setForm((s) => ({ ...s, trangThai: e.target.value === 'true' }))}
                  >
                    <option value="false">Chưa hoàn thành</option>
                    <option value="true">Đã hoàn thành</option>
                  </select>
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày bắt đầu
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={toDateInput(form.ngayBatDau)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayBatDau: fromDateInput(e.target.value) }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày kết thúc
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={toDateInput(form.ngayKetThuc)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayKetThuc: fromDateInput(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="muted" style={{ fontSize: 12 }}>
                Lịch công tác chỉ được tạo trong giai đoạn nhân viên có quá trình công tác hiệu lực.
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>
                  Địa điểm
                </label>
                <textarea
                  className="input"
                  rows={3}
                  value={String(form.diaDiem ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, diaDiem: e.target.value }))}
                />
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>
                  Mục đích
                </label>
                <textarea
                  className="input"
                  rows={4}
                  value={String(form.mucDich ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, mucDich: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {detailTrip ? (
        <div className="modalOverlay" onMouseDown={() => setDetailTrip(null)}>
          <div className="card modalCard" style={{ maxWidth: 860 }} onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Chi tiết lịch công tác</div>
                <div className="muted" style={{ marginTop: 6 }}>
                  {detailTrip.maCongTac} · {employeeNameById.get(detailTrip.nhanVienId) || `ID: ${detailTrip.nhanVienId}`}
                </div>
              </div>
              <button className="btn" onClick={() => setDetailTrip(null)}>
                Đóng
              </button>
            </div>

            <div className="stack16">
              <div className="detailGrid">
                <div>
                  <span className="muted">Mã công tác</span>
                  <strong>{detailTrip.maCongTac}</strong>
                </div>
                <div>
                  <span className="muted">Nhân viên</span>
                  <strong>{employeeNameById.get(detailTrip.nhanVienId) || `ID: ${detailTrip.nhanVienId}`}</strong>
                </div>
                <div>
                  <span className="muted">Trạng thái</span>
                  <strong>{detailTrip.trangThai ? 'Đã hoàn thành' : 'Chưa hoàn thành'}</strong>
                </div>
                <div>
                  <span className="muted">Thời lượng</span>
                  <strong>{getTripDurationText(detailTrip)}</strong>
                </div>
                <div>
                  <span className="muted">Bắt đầu</span>
                    <strong>{toDisplayDate(detailTrip.ngayBatDau)}</strong>
                </div>
                <div>
                  <span className="muted">Kết thúc</span>
                    <strong>{toDisplayDate(detailTrip.ngayKetThuc)}</strong>
                </div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Địa điểm</div>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {detailTrip.diaDiem?.trim() ? detailTrip.diaDiem : 'Không có địa điểm'}
                </div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Mục đích</div>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {detailTrip.mucDich?.trim() ? detailTrip.mucDich : 'Không có mục đích'}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

