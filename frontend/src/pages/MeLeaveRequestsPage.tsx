import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CreateLeaveRequest, LeaveRequest, LeaveRequestStatus, LeaveRequestType } from '../lib/leaveRequestsApi'
import { cancelMyLeaveRequest, createMyLeaveRequest } from '../lib/leaveRequestsApi'
import { listMyLeaveRequests } from '../lib/selfHrmApi'
import { useToast } from '../components/toast'

const emptyForm: CreateLeaveRequest = {
  loaiDon: 'NGHI_PHEP',
  tuNgay: '',
  denNgay: '',
  lyDo: '',
}

function toDatetimeLocal(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 16)
}

function toDisplayDate(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
}

function fromDatetimeLocal(value: string): string {
  if (!value) return ''
  return value.length === 16 ? `${value}:00` : value
}

function statusLabel(status: LeaveRequestStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Chờ duyệt'
    case 'APPROVED':
      return 'Đã duyệt'
    case 'REJECTED':
      return 'Từ chối'
    case 'CANCELLED':
      return 'Đã hủy'
  }
}

function typeLabel(type: LeaveRequestType): string {
  switch (type) {
    case 'NGHI_PHEP':
      return 'Nghỉ phép'
    case 'TANG_CA':
      return 'Tăng ca'
  }
}

function buildDefaultForm(): CreateLeaveRequest {
  const now = new Date()
  const end = new Date(now)
  end.setDate(end.getDate() + 1)
  const toLocalInputValue = (date: Date) => {
    const tz = date.getTimezoneOffset() * 60000
    return new Date(date.getTime() - tz).toISOString().slice(0, 16)
  }
  return {
    loaiDon: 'NGHI_PHEP',
    tuNgay: `${toLocalInputValue(now)}:00`,
    denNgay: `${toLocalInputValue(end)}:00`,
    lyDo: '',
  }
}

function explainLeaveRequestError(message: string) {
  if (message.includes('Nhan vien chua co qua trinh cong tac hieu luc vao ngay')) {
    return 'Bạn chỉ có thể tạo đơn trong giai đoạn công tác đang có hiệu lực. Hãy kiểm tra lại ngày trong đơn hoặc hợp đồng hiện hành.'
  }
  if (message.includes('Nhan vien chua co qua trinh cong tac hieu luc trong thang')) {
    return 'Bạn chưa có giai đoạn công tác hiệu lực trong tháng này nên hệ thống không thể xử lý đơn.'
  }
  return message
}

export function MeLeaveRequestsPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: LeaveRequest[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<CreateLeaveRequest>(emptyForm)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listMyLeaveRequests({
        keyword: keyword.trim() || undefined,
        status: status === '' ? undefined : (status as LeaveRequestStatus),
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
  }, [keyword, status, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setForm(buildDefaultForm())
    setOpen(true)
  }

  async function onSave() {
    const from = fromDatetimeLocal(form.tuNgay)
    const to = fromDatetimeLocal(form.denNgay)
    const lyDo = String(form.lyDo ?? '').trim()
    if (!from || !to) {
      toast.error('Lưu thất bại', 'Vui lòng nhập đủ ngày bắt đầu và ngày kết thúc')
      return
    }
    if (new Date(to).getTime() < new Date(from).getTime()) {
      toast.error('Lưu thất bại', 'Đến ngày phải lớn hơn hoặc bằng từ ngày')
      return
    }
    if (!lyDo) {
      toast.error('Lưu thất bại', form.loaiDon === 'TANG_CA' ? 'Vui lòng nhập lý do tăng ca' : 'Vui lòng nhập lý do nghỉ')
      return
    }
    setSaving(true)
    try {
      await createMyLeaveRequest({
        loaiDon: form.loaiDon,
        tuNgay: from,
        denNgay: to,
        lyDo,
      })
      toast.success('Gửi đơn thành công', form.loaiDon === 'TANG_CA' ? 'Đơn tăng ca đã được tạo.' : 'Đơn nghỉ phép đã được tạo.')
      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = explainLeaveRequestError(String(e?.response?.data?.message ?? e?.message ?? 'Không gửi được đơn'))
      toast.error('Gửi đơn thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onCancel(id: number) {
    if (!confirm('Hủy đơn này?')) return
    try {
      await cancelMyLeaveRequest(id)
      toast.success('Đã hủy', 'Đơn đã được hủy.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không hủy được đơn')
      toast.error('Hủy đơn thất bại', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Đơn nhân viên</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Gửi và theo dõi đơn nghỉ phép, đơn tăng ca của bạn.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Tạo đơn
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 520px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo mã đơn / lý do / ghi chú..."
              style={{ maxWidth: 360 }}
            />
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
              <option value="PENDING">Chờ duyệt</option>
              <option value="APPROVED">Đã duyệt</option>
              <option value="REJECTED">Từ chối</option>
              <option value="CANCELLED">Đã hủy</option>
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

        {error ? (
          <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>
            {error}
          </div>
        ) : null}

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Loại đơn</th>
                <th>Từ ngày</th>
                <th>Đến ngày</th>
                <th>Số ngày</th>
                <th>Trạng thái</th>
                <th>Lý do</th>
                <th>Ghi chú duyệt</th>
                <th style={{ width: 160 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((item) => (
                  <tr key={item.id}>
                    <td>{item.maDon}</td>
                    <td>{typeLabel(item.loaiDon)}</td>
                    <td>{toDisplayDate(item.tuNgay)}</td>
                    <td>{toDisplayDate(item.denNgay)}</td>
                    <td>{item.soNgay}</td>
                    <td>{statusLabel(item.trangThai)}</td>
                    <td>{item.lyDo}</td>
                    <td>{item.ghiChuDuyet || ''}</td>
                    <td>
                      {item.trangThai === 'PENDING' ? (
                        <button className="btn" onClick={() => void onCancel(item.id)}>
                          Hủy đơn
                        </button>
                      ) : null}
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>Tạo đơn</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={() => void onSave()} disabled={saving}>
                  {saving ? 'Đang gửi...' : 'Gửi đơn'}
                </button>
              </div>
            </div>

            <div className="stack12" style={{ maxWidth: 760 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Loại đơn</label>
                  <select
                    className="input"
                    value={form.loaiDon}
                    onChange={(e) => setForm((s) => ({ ...s, loaiDon: e.target.value as LeaveRequestType }))}
                  >
                    <option value="NGHI_PHEP">Nghỉ phép</option>
                    <option value="TANG_CA">Tăng ca</option>
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Từ ngày</label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={toDatetimeLocal(form.tuNgay)}
                    onChange={(e) => setForm((s) => ({ ...s, tuNgay: fromDatetimeLocal(e.target.value) }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Đến ngày</label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={toDatetimeLocal(form.denNgay)}
                    onChange={(e) => setForm((s) => ({ ...s, denNgay: fromDatetimeLocal(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="muted" style={{ fontSize: 12 }}>
                Đơn chỉ được tạo trong khoảng thời gian bạn có quá trình công tác hiệu lực.
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>
                  {form.loaiDon === 'TANG_CA' ? 'Lý do tăng ca' : 'Lý do nghỉ phép'}
                </label>
                <textarea
                  className="input"
                  rows={4}
                  value={form.lyDo}
                  onChange={(e) => setForm((s) => ({ ...s, lyDo: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

