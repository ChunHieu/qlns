import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Payroll, PayrollItemType, UpsertPayroll } from '../lib/payrollApi'
import { createPayroll, deletePayroll, getEffectivePosition, getPayrollDetail, listPayroll, recalculatePayroll, updatePayroll } from '../lib/payrollApi'
import { useToast } from '../components/toast'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { Combobox } from '../components/Combobox'
import { exportToExcel } from '../lib/excelExport'
import { useConfirm } from '../components/confirm'

const emptyForm: UpsertPayroll = {
  nhanVienId: 0,
  chucVuId: 0,
  thoiGianLamViecId: 0,
  ngayThanhToan: '',
  phuongThucThanhToan: 'MOMO',
  items: [],
}

type DraftSelections = Record<PayrollItemType, number | null>

const itemTypeLabels: Record<PayrollItemType, string> = {
  PHU_CAP: 'Phụ cấp',
  KHEN_THUONG: 'Khen thưởng',
  KHOAN_TRU: 'Khoản trừ',
}

function nowLocalDateTimeInputValue() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toIsoLocalDateTime(v: string) {
  if (!v) return v
  return v.length === 16 ? `${v}:00` : v
}

function toDisplayDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('vi-VN')
}

function monthRange(value: string): { paidFrom?: string; paidTo?: string } {
  if (!value) return {}
  const [year, month] = value.split('-').map(Number)
  if (!year || !month) return {}
  const from = `${year}-${String(month).padStart(2, '0')}-01T00:00:00`
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 }
  const paidTo = `${next.year}-${String(next.month).padStart(2, '0')}-01T00:00:00`
  return { paidFrom: from, paidTo }
}

export function PayrollPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [paidMonth, setPaidMonth] = useState('')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: Payroll[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [lookups, setLookups] = useState<{
    nhanvien: LookupItem[]
    thoigianlamviec: LookupItem[]
    phucap: LookupItem[]
    khenthuong: LookupItem[]
    khoantru: LookupItem[]
  }>({
    nhanvien: [],
    thoigianlamviec: [],
    phucap: [],
    khenthuong: [],
    khoantru: [],
  })

  const employeeNameById = useMemo(() => new Map(lookups.nhanvien.map((x) => [x.id, x.name])), [lookups.nhanvien])

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Payroll | null>(null)
  const [form, setForm] = useState<UpsertPayroll>(emptyForm)
  const [draftSelections, setDraftSelections] = useState<DraftSelections>({
    PHU_CAP: null,
    KHEN_THUONG: null,
    KHOAN_TRU: null,
  })
  const [saving, setSaving] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailPayroll, setDetailPayroll] = useState<Payroll | null>(null)
  const [effectivePositionName, setEffectivePositionName] = useState('')
  const workTimeOptions = useMemo(() => {
    if (!form.nhanVienId) return []
    const prefix = `NV ${form.nhanVienId} -`
    return lookups.thoigianlamviec.filter((x) => x.name.startsWith(prefix))
  }, [form.nhanVienId, lookups.thoigianlamviec])
  const selectedWorkTimeOption = useMemo(
    () => workTimeOptions.find((item) => item.id === form.thoiGianLamViecId) ?? null,
    [workTimeOptions, form.thoiGianLamViecId],
  )

  const itemLookupMap = useMemo(
    () => ({
      PHU_CAP: new Map(lookups.phucap.map((item) => [item.id, item])),
      KHEN_THUONG: new Map(lookups.khenthuong.map((item) => [item.id, item])),
      KHOAN_TRU: new Map(lookups.khoantru.map((item) => [item.id, item])),
    }),
    [lookups.phucap, lookups.khenthuong, lookups.khoantru],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const range = monthRange(paidMonth)
      const res = await listPayroll({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        paymentMethod: paymentMethodFilter || undefined,
        ...range,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      setError(msg)
      toast.error('Tải danh sách thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, employeeId, paidMonth, paymentMethodFilter, page, size, toast])

  const reloadAndRecalculate = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const range = monthRange(paidMonth)
      await recalculatePayroll({ employeeId: Number.isFinite(emp as any) ? emp : undefined })
      const res = await listPayroll({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        paymentMethod: paymentMethodFilter || undefined,
        ...range,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
      toast.success('Đã tải lại', 'Bảng lương đã được cập nhật theo dữ liệu hiện tại.')
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      setError(msg)
      toast.error('Tải lại thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, employeeId, paidMonth, paymentMethodFilter, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    ;(async () => {
      try {
        const [nhanvien, thoigianlamviec, phucap, khenthuong, khoantru] = await Promise.all([
          getLookup('nhanvien'),
          getLookup('thoigianlamviec'),
          getLookup('phucap'),
          getLookup('khenthuong'),
          getLookup('khoantru'),
        ])
        setLookups({ nhanvien, thoigianlamviec, phucap, khenthuong, khoantru })
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu chọn')
        toast.error('Tải dữ liệu chọn thất bại', msg)
      }
    })()
  }, [toast])

  useEffect(() => {
    if (!open || !form.nhanVienId || !form.thoiGianLamViecId) {
      setEffectivePositionName('')
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await getEffectivePosition({
          nhanVienId: form.nhanVienId,
          thoiGianLamViecId: form.thoiGianLamViecId,
        })
        if (!cancelled) {
          setEffectivePositionName(res.tenChucVu || `ID: ${res.chucVuId}`)
          setForm((s) => ({ ...s, chucVuId: res.chucVuId ?? 0 }))
        }
      } catch {
        if (!cancelled) setEffectivePositionName('')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, form.nhanVienId, form.thoiGianLamViecId])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setEditing(null)
    setEffectivePositionName('')
    setDraftSelections({ PHU_CAP: null, KHEN_THUONG: null, KHOAN_TRU: null })
    setForm({ ...emptyForm, ngayThanhToan: toIsoLocalDateTime(nowLocalDateTimeInputValue()) })
    setOpen(true)
  }

  function startEdit(p: Payroll) {
    setEditing(p)
    setEffectivePositionName('')
    setDraftSelections({ PHU_CAP: null, KHEN_THUONG: null, KHOAN_TRU: null })
    setForm({
      nhanVienId: p.nhanVienId,
      chucVuId: p.chucVuId,
      thoiGianLamViecId: p.thoiGianLamViecId,
      ngayThanhToan: p.ngayThanhToan,
      phuongThucThanhToan: p.phuongThucThanhToan,
      items: p.items.map((item) => ({ loai: item.loai, refId: item.refId })),
    })
    setOpen(true)
  }

  async function openDetail(id: number) {
    setDetailOpen(true)
    setDetailLoading(true)
    try {
      setDetailPayroll(await getPayrollDetail(id))
    } catch (e: any) {
      setDetailOpen(false)
      toast.error('Tải chi tiết thất bại', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được chi tiết lương'))
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleExportAll() {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const range = monthRange(paidMonth)
      const params = {
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        paymentMethod: paymentMethodFilter || undefined,
        ...range,
        size: 500,
      }
      const first = await listPayroll({ ...params, page: 0 })
      const rows = [...first.content]
      for (let nextPage = 1; nextPage < first.totalPages; nextPage += 1) {
        const next = await listPayroll({ ...params, page: nextPage })
        rows.push(...next.content)
      }
      if (rows.length === 0) {
        toast.info('Thông báo', 'Không có dữ liệu để xuất.')
        return
      }
      const exportData = rows.map((p) => ({
        ID: p.id,
        'Nhân viên': employeeNameById.get(p.nhanVienId) || `ID: ${p.nhanVienId}`,
        'Tổng thu nhập': p.tongThuNhap,
        'Ngày thanh toán': p.ngayThanhToan,
        'Phương thức': p.phuongThucThanhToan,
        'Phụ cấp': p.tenPhuCapId || '',
        'Khen thưởng': p.lyDoKhenThuongId || '',
        'Khoản trừ': p.tenKhoanTruId || '',
      }))
      exportToExcel(exportData, `Bang_Lương_HRM_${new Date().getTime()}`, 'BangLương')
      toast.success('Xuất Excel thành công', `Đã xuất ${rows.length} bảng lương.`)
    } catch (e: any) {
      toast.error('Xuất Excel thất bại', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được toàn bộ dữ liệu'))
    } finally {
      setLoading(false)
    }
  }

  function addItem(type: PayrollItemType) {
    const refId = draftSelections[type]
    if (!refId) return
    const exists = form.items.some((item) => item.loai === type && item.refId === refId)
    if (exists) {
      toast.info('Thông báo', `${itemTypeLabels[type]} đã được chọn.`)
      return
    }
    setForm((s) => ({
      ...s,
      items: [...s.items, { loai: type, refId }],
    }))
    setDraftSelections((s) => ({ ...s, [type]: null }))
  }

  function removeItem(type: PayrollItemType, refId: number) {
    setForm((s) => ({
      ...s,
      items: s.items.filter((item) => !(item.loai === type && item.refId === refId)),
    }))
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await updatePayroll(editing.id, form)
        toast.success('Cập nhật thành công', 'Bảng lương đã được cập nhật.')
      } else {
        await createPayroll(form)
        toast.success('Thêm thành công', 'Bảng lương mới đã được tạo.')
      }
      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Lưu thất bại')
      setError(msg)
      toast.error('Lưu thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    const ok = await confirm({
      title: 'Xóa dòng lương?',
      message: 'Bảng lương này sẽ bị xóa khỏi hệ thống.',
      confirmText: 'Xóa',
      tone: 'danger',
    })
    if (!ok) return
    setError(null)
    try {
      await deletePayroll(id)
      toast.success('Đã xóa', 'Dòng lương đã được xóa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xóa thất bại')
      setError(msg)
      toast.error('Xóa thất bại', msg)
    }
  }

  const previewItems = useMemo(() => {
    return form.items
      .map((item) => {
        const lookup = itemLookupMap[item.loai].get(item.refId)
        return {
          loai: item.loai,
          refId: item.refId,
          name: lookup?.name ?? `ID: ${item.refId}`,
        }
      })
      .sort((a, b) => a.loai.localeCompare(b.loai) || a.name.localeCompare(b.name))
  }, [form.items, itemLookupMap])

  const groupedPreview = useMemo(() => {
    const byType = {
      PHU_CAP: previewItems.filter((item) => item.loai === 'PHU_CAP'),
      KHEN_THUONG: previewItems.filter((item) => item.loai === 'KHEN_THUONG'),
      KHOAN_TRU: previewItems.filter((item) => item.loai === 'KHOAN_TRU'),
    }
    return byType
  }, [previewItems])

  const detailGroupedItems = useMemo(() => {
    const items = detailPayroll?.items ?? []
    return {
      PHU_CAP: items.filter((item) => item.loai === 'PHU_CAP'),
      KHEN_THUONG: items.filter((item) => item.loai === 'KHEN_THUONG'),
      KHOAN_TRU: items.filter((item) => item.loai === 'KHOAN_TRU'),
    }
  }, [detailPayroll])

  function formatMoney(value?: number | null) {
    return Number(value ?? 0).toLocaleString('vi-VN')
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Lương</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý bảng lương theo từng kỳ công và danh sách khoản mục.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={() => void handleExportAll()} title="Xuất toàn bộ dữ liệu theo bộ lọc hiện tại ra Excel">
            Xuất Excel
          </button>
          <button className="btn" onClick={reloadAndRecalculate} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm bảng lương
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 420px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo phương thức thanh toán..."
              style={{ maxWidth: 520 }}
            />
            <div style={{ width: 260 }}>
              <Combobox
                items={lookups.nhanvien}
                valueId={employeeId ? Number(employeeId) : null}
                onChange={(v) => {
                  setEmployeeId(v ? String(v) : '')
                  setPage(0)
                }}
                placeholder="Lọc theo nhân viên..."
                emptyText="Không tìm thấy nhân viên"
              />
            </div>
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

        <div className="filterGrid" style={{ marginTop: 12 }}>
            <input
              className="input"
              type="month"
              value={paidMonth}
              onChange={(event) => {
                setPaidMonth(event.target.value)
                setPage(0)
              }}
            />
            <input
              className="input"
              value={paymentMethodFilter}
              onChange={(event) => {
                setPaymentMethodFilter(event.target.value)
                setPage(0)
              }}
              placeholder="Lọc phương thức thanh toán..."
            />
            <button
              className="btn"
              type="button"
              onClick={() => {
                setKeyword('')
                setEmployeeId('')
                setPaidMonth('')
                setPaymentMethodFilter('')
                setPage(0)
              }}
            >
              Xóa lọc
            </button>
        </div>

        {error ? (
          <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>
            {error}
          </div>
        ) : null}

        <div style={{ marginTop: 12, overflowX: 'hidden' }}>
          <table className="table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <colgroup>
              <col style={{ width: '17%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '16%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>NV</th>
                <th>Tổng thu nhập</th>
                <th>Phụ cấp</th>
                <th>Khen thưởng</th>
                <th>Khoản trừ</th>
                <th>Ngày thanh toán</th>
                <th>Phương thức</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {employeeNameById.get(p.nhanVienId) ? (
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
                              setEmployeeId(String(p.nhanVienId))
                              setPage(0)
                            }}
                            title={`Xem tất cả lương của ${employeeNameById.get(p.nhanVienId)}`}
                          >
                            {employeeNameById.get(p.nhanVienId)}
                          </span>

                        </>
                      ) : (
                        <span
                          style={{ cursor: 'pointer', color: 'var(--primary)', whiteSpace: 'nowrap' }}
                          onClick={() => {
                            setEmployeeId(String(p.nhanVienId))
                            setPage(0)
                          }}
                        >
                          {p.nhanVienId}
                        </span>
                      )}
                    </td>
                    <td style={{ fontWeight: 900 }}>{Number(p.tongThuNhap).toLocaleString('vi-VN')}</td>
                    <td title={p.tenPhuCapId || ''}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {p.tenPhuCapId || '-'}
                      </span>
                    </td>
                    <td title={p.lyDoKhenThuongId || ''}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {p.lyDoKhenThuongId || '-'}
                      </span>
                    </td>
                    <td title={p.tenKhoanTruId || ''}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {p.tenKhoanTruId || '-'}
                      </span>
                    </td>
                    <td title={toDisplayDate(p.ngayThanhToan)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {toDisplayDate(p.ngayThanhToan)}
                      </span>
                    </td>
                    <td title={p.phuongThucThanhToan}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {p.phuongThucThanhToan}
                      </span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => void openDetail(p.id)}>
                          Chi tiết
                        </button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => startEdit(p)}>
                          Sửa
                        </button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => onDelete(p.id)}>
                          Xóa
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật bảng lương' : 'Thêm bảng lương'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </div>

            {error ? (
              <div className="muted" style={{ marginBottom: 12, color: 'rgba(251,113,133,0.95)' }}>
                {error}
              </div>
            ) : null}

            <div className="stack12" style={{ maxWidth: 920 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Nhân viên
                  </label>
                  <Combobox
                    items={lookups.nhanvien}
                    valueId={form.nhanVienId || null}
                    onChange={(v) =>
                      setForm((s) => ({
                        ...s,
                        nhanVienId: v ?? 0,
                        thoiGianLamViecId: 0,
                        chucVuId: 0,
                      }))
                    }
                    placeholder="Gõ tên nhân viên..."
                    emptyText="Không tìm thấy nhân viên"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Chức vụ hiệu lực
                  </label>
                  <input
                    className="input"
                    value={effectivePositionName || 'Tự động theo thời gian làm việc'}
                    readOnly
                  />
                  <div className="muted" style={{ fontSize: 12 }}>
                    Hệ thống tự lấy chức vụ theo quá trình công tác của tháng công đã chọn.
                  </div>
                </div>
                <div className="stack8" style={{ flex: '1 1 180px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Thời gian làm việc
                  </label>
                  <Combobox
                    items={workTimeOptions}
                    valueId={form.thoiGianLamViecId || null}
                    onChange={(v) => setForm((s) => ({ ...s, thoiGianLamViecId: v ?? 0 }))}
                    placeholder="Gõ để tìm số ngày công..."
                    emptyText={form.nhanVienId ? 'Không tìm thấy dữ liệu' : 'Chọn nhân viên trước'}
                  />
                  {selectedWorkTimeOption ? (
                    <div className="muted" style={{ fontSize: 12 }}>
                      {selectedWorkTimeOption.name}
                    </div>
                  ) : null}
                </div>
              </div>

              {(['PHU_CAP', 'KHEN_THUONG', 'KHOAN_TRU'] as PayrollItemType[]).map((type) => (
                <div key={type} className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    {itemTypeLabels[type]}
                  </label>
                  <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 360px' }}>
                      <Combobox
                        items={type === 'PHU_CAP' ? lookups.phucap : type === 'KHEN_THUONG' ? lookups.khenthuong : lookups.khoantru}
                        valueId={draftSelections[type]}
                        onChange={(v) => setDraftSelections((s) => ({ ...s, [type]: v }))}
                        placeholder={`Chọn ${itemTypeLabels[type].toLowerCase()}...`}
                        emptyText="Không tìm thấy dữ liệu"
                      />
                    </div>
                    <button className="btn" type="button" onClick={() => addItem(type)}>
                      Thêm mục
                    </button>
                  </div>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    {groupedPreview[type].length === 0 ? (
                      <span className="muted">Chưa có mục nào</span>
                    ) : (
                      groupedPreview[type].map((item) => (
                        <div key={`${type}-${item.refId}`} className="pill" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span>{item.name}</span>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 8px', minHeight: 0 }}
                            onClick={() => removeItem(type, item.refId)}
                          >
                            X
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày thanh toán
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={String(form.ngayThanhToan || '').slice(0, 10)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayThanhToan: `${e.target.value}T00:00:00` }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Phương thức
                  </label>
                  <input
                    className="input"
                    value={form.phuongThucThanhToan}
                    onChange={(e) => setForm((s) => ({ ...s, phuongThucThanhToan: e.target.value }))}
                  />
                </div>
              </div>

              <div className="card" style={{ padding: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Tóm tắt khoản mục</div>
                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <span className="pill">Phụ cấp: {groupedPreview.PHU_CAP.length}</span>
                  <span className="pill">Khen thưởng: {groupedPreview.KHEN_THUONG.length}</span>
                  <span className="pill">Khoản trừ: {groupedPreview.KHOAN_TRU.length}</span>
                  <span className="pill">Tổng mục: {form.items.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {detailOpen ? (
        <div className="modalOverlay" onMouseDown={() => !detailLoading && setDetailOpen(false)}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()} style={{ maxWidth: 960 }}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Chi tiết bảng lương</div>
                {detailPayroll ? (
                  <div className="muted" style={{ marginTop: 6 }}>
                    {employeeNameById.get(detailPayroll.nhanVienId) || `ID: ${detailPayroll.nhanVienId}`} · {detailPayroll.thangNam || 'Chưa rõ kỳ'}
                  </div>
                ) : null}
              </div>
              <button className="btn" onClick={() => setDetailOpen(false)} disabled={detailLoading}>
                Đóng
              </button>
            </div>

            {detailLoading ? (
              <div className="muted">Đang tải chi tiết...</div>
            ) : detailPayroll ? (
              <div className="stack16">
                <div className="detailGrid">
                  <div>
                    <span className="muted">Nhân viên</span>
                    <strong>{employeeNameById.get(detailPayroll.nhanVienId) || `ID: ${detailPayroll.nhanVienId}`}</strong>
                  </div>
                  <div>
                    <span className="muted">Chức vụ</span>
                    <strong>{detailPayroll.tenChucVu || `ID: ${detailPayroll.chucVuId}`}</strong>
                  </div>
                  <div>
                    <span className="muted">Kỳ công</span>
                    <strong>{detailPayroll.thangNam || 'Chưa rõ'}</strong>
                  </div>
                  <div>
                    <span className="muted">Phương thức</span>
                    <strong>{detailPayroll.phuongThucThanhToan}</strong>
                  </div>
                  <div>
                    <span className="muted">Ngày thanh toán</span>
                    <strong>{toDisplayDate(detailPayroll.ngayThanhToan)}</strong>
                  </div>
                  <div>
                    <span className="muted">Tổng thu nhập</span>
                    <strong>{formatMoney(detailPayroll.tongThuNhap)} VND</strong>
                  </div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div style={{ fontWeight: 800, marginBottom: 10 }}>Cấu phần tính lương</div>
                  <div className="detailGrid">
                    <div>
                      <span className="muted">Lương cơ bản</span>
                      <strong>{formatMoney(detailPayroll.luongCoBan)} VND</strong>
                    </div>
                    <div>
                      <span className="muted">Lương theo ngày</span>
                      <strong>{formatMoney(detailPayroll.luongTheoNgay)} VND</strong>
                    </div>
                    <div>
                      <span className="muted">Công gốc</span>
                      <strong>{detailPayroll.soNgayCongGoc ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Nghỉ đã duyệt</span>
                      <strong>{detailPayroll.tongNgayNghiDaDuyet ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Tăng ca đã duyệt</span>
                      <strong>{detailPayroll.tongNgayTangCaDaDuyet ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Công tính lương</span>
                      <strong>{detailPayroll.soNgayCongTinhLuong ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Lương công thường</span>
                      <strong>{formatMoney(detailPayroll.luongCongThuong)} VND</strong>
                    </div>
                    <div>
                      <span className="muted">Lương tăng ca</span>
                      <strong>{formatMoney(detailPayroll.luongTangCa)} VND</strong>
                    </div>
                    <div>
                      <span className="muted">Tổng phụ cấp</span>
                      <strong>{formatMoney(detailPayroll.tongPhuCap)} VND</strong>
                    </div>
                    <div>
                      <span className="muted">Tổng khen thưởng</span>
                      <strong>{formatMoney(detailPayroll.tongKhenThuong)} VND</strong>
                    </div>
                    <div>
                      <span className="muted">Tổng khoản trừ</span>
                      <strong>{formatMoney(detailPayroll.tongKhoanTru)} VND</strong>
                    </div>
                  </div>
                </div>

                {(['PHU_CAP', 'KHEN_THUONG', 'KHOAN_TRU'] as PayrollItemType[]).map((type) => (
                  <div key={type} className="card" style={{ padding: 14 }}>
                    <div style={{ fontWeight: 800, marginBottom: 10 }}>{itemTypeLabels[type]}</div>
                    {detailGroupedItems[type].length === 0 ? (
                      <div className="muted">Không có dữ liệu</div>
                    ) : (
                      <div className="stack8">
                        {detailGroupedItems[type].map((item) => (
                          <div key={`${type}-${item.id ?? item.refId}`} className="taskItem">
                            <span>{item.tenMuc}</span>
                            <strong>{formatMoney(item.soTien)} VND</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="muted">Không có dữ liệu chi tiết</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}








