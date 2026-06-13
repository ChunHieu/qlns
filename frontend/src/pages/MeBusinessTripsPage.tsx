import { useCallback, useEffect, useMemo, useState } from 'react'
import type { BusinessTrip } from '../lib/businessTripsApi'
import { listMyBusinessTrips } from '../lib/selfHrmApi'
import { useToast } from '../components/toast'

function fmtDt(v?: string | null): string {
  if (!v) return '-'
  const date = new Date(v)
  if (Number.isNaN(date.getTime())) return v
  return date.toLocaleDateString('vi-VN')
}

export function MeBusinessTripsPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: BusinessTrip[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const st = status === '' ? undefined : status === 'true'
      const res = await listMyBusinessTrips({
        keyword: keyword.trim() || undefined,
        status: st,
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

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Lịch công tác</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Lịch công tác được gán cho bạn (chỉ xem).
          </div>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          {loading ? 'Đang tải...' : 'Tải lại'}
        </button>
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
              placeholder="Tìm theo mã / địa điểm / mục đích..."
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

        {error ? (
          <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>
            {error}
          </div>
        ) : null}

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Bắt đầu</th>
                <th>Kết thúc</th>
                <th>Địa điểm</th>
                <th>Mục đích</th>
                <th>Trạng thái</th>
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
                    <td style={{ fontWeight: 900 }}>{b.maCongTac}</td>
                    <td>{fmtDt(b.ngayBatDau)}</td>
                    <td>{fmtDt(b.ngayKetThuc)}</td>
                    <td>{b.diaDiem}</td>
                    <td>{b.mucDich}</td>
                    <td>{b.trangThai ? 'Đã hoàn thành' : 'Chưa hoàn thành'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

