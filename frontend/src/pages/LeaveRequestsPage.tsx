import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LeaveRequest, LeaveRequestStatus, LeaveRequestType } from '../lib/leaveRequestsApi'
import { approveLeaveRequest, listLeaveRequests, rejectLeaveRequest } from '../lib/leaveRequestsApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'

function toDisplayDate(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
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

function explainLeaveRequestError(message: string) {
  if (message.includes('Nhan vien chua co qua trinh cong tac hieu luc vao ngay')) {
    return 'Đơn này nằm ngoài giai đoạn công tác hiệu lực của nhân viên, nên không thể tạo hoặc duyệt.'
  }
  if (message.includes('Nhan vien chua co qua trinh cong tac hieu luc trong thang')) {
    return 'Nhân viên chưa có giai đoạn công tác hiệu lực trong tháng liên quan đến đơn này.'
  }
  return message
}

export function LeaveRequestsPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [status, setStatus] = useState<string>('PENDING')
  const [requestType, setRequestType] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: LeaveRequest[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })
  const [employees, setEmployees] = useState<LookupItem[]>([])
  const [reviewing, setReviewing] = useState<LeaveRequest | null>(null)
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve')
  const [reviewNote, setReviewNote] = useState('')
  const [saving, setSaving] = useState(false)

  const employeeNameById = useMemo(() => new Map(employees.map((x) => [x.id, x.name])), [employees])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const res = await listLeaveRequests({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        status: status === '' ? undefined : (status as LeaveRequestStatus),
        requestType: requestType === '' ? undefined : (requestType as LeaveRequestType),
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
  }, [keyword, employeeId, status, requestType, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    ;(async () => {
      try {
        setEmployees(await getLookup('nhanvien'))
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được nhân viên')
        toast.error('Tải dữ liệu chọn thất bại', msg)
      }
    })()
  }, [toast])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function openReview(item: LeaveRequest, action: 'approve' | 'reject') {
    setReviewing(item)
    setReviewAction(action)
    setReviewNote('')
  }

  async function submitReview() {
    if (!reviewing) return
    if (reviewAction === 'reject' && !reviewNote.trim()) {
      toast.error('Lưu thất bại', 'Vui lòng nhập ghi chú từ chối')
      return
    }
    setSaving(true)
    try {
      if (reviewAction === 'approve') {
        await approveLeaveRequest(reviewing.id, { ghiChuDuyet: reviewNote.trim() || undefined })
        toast.success('Đã duyệt', 'Đơn đã được phê duyệt.')
      } else {
        await rejectLeaveRequest(reviewing.id, { ghiChuDuyet: reviewNote.trim() })
        toast.success('Đã từ chối', 'Đơn đã bị từ chối.')
      }
      setReviewing(null)
      setReviewNote('')
      await load()
    } catch (e: any) {
      const msg = explainLeaveRequestError(String(e?.response?.data?.message ?? e?.message ?? 'Không xử lý được đơn'))
      toast.error('Xử lý thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Đơn nhân viên</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý và duyệt đơn nghỉ phép, đơn tăng ca của nhân viên.
          </div>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          {loading ? 'Đang tải...' : 'Tải lại'}
        </button>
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
              placeholder="Tìm theo mã đơn / lý do / ghi chú..."
              style={{ maxWidth: 360 }}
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
              <option value="PENDING">Chờ duyệt</option>
              <option value="APPROVED">Đã duyệt</option>
              <option value="REJECTED">Từ chối</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
            <select
              className="input"
              value={requestType}
              onChange={(e) => {
                setRequestType(e.target.value)
                setPage(0)
              }}
              style={{ maxWidth: 200 }}
            >
              <option value="">Tất cả loại đơn</option>
              <option value="NGHI_PHEP">Nghỉ phép</option>
              <option value="TANG_CA">Tăng ca</option>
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
                <th>Nhân viên</th>
                <th>Loại đơn</th>
                <th>Từ ngày</th>
                <th>Đến ngày</th>
                <th>Số ngày</th>
                <th>Trạng thái</th>
                <th>Lý do</th>
                <th>Ghi chú duyệt</th>
                <th style={{ width: 220 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={10} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((item) => (
                  <tr key={item.id}>
                    <td>{item.maDon}</td>
                    <td>{employeeNameById.get(item.nhanVienId) || `ID: ${item.nhanVienId}`}</td>
                    <td>{typeLabel(item.loaiDon)}</td>
                    <td>{toDisplayDate(item.tuNgay)}</td>
                    <td>{toDisplayDate(item.denNgay)}</td>
                    <td>{item.soNgay}</td>
                    <td>{statusLabel(item.trangThai)}</td>
                    <td>{item.lyDo}</td>
                    <td>{item.ghiChuDuyet || ''}</td>
                    <td>
                      {item.trangThai === 'PENDING' ? (
                        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                          <button className="btn" onClick={() => openReview(item, 'approve')}>
                            Duyệt
                          </button>
                          <button className="btn" onClick={() => openReview(item, 'reject')}>
                            Từ chối
                          </button>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {reviewing ? (
        <div className="modalOverlay" onMouseDown={() => !saving && setReviewing(null)}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 900, fontSize: 18 }}>{reviewAction === 'approve' ? 'Duyệt đơn' : 'Từ chối đơn'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setReviewing(null)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={() => void submitReview()} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Xác nhận'}
                </button>
              </div>
            </div>

            <div className="stack12" style={{ maxWidth: 760 }}>
              <div className="muted" style={{ fontSize: 13 }}>
                {reviewAction === 'approve' ? 'Bạn đang duyệt đơn này.' : 'Bạn đang từ chối đơn này.'}
              </div>
              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>Ghi chú duyệt</label>
                <textarea
                  className="input"
                  rows={4}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={reviewAction === 'approve' ? 'Ghi chú thêm (không bắt buộc)...' : 'Nhập lý do từ chối...'}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

