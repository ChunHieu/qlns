import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Payroll, PayrollItemType } from '../lib/payrollApi'
import { getPayrollDetail } from '../lib/payrollApi'
import { listMyPayroll } from '../lib/selfHrmApi'
import { useToast } from '../components/toast'

const itemTypeLabels: Record<PayrollItemType, string> = {
  PHU_CAP: 'Phu cap',
  KHEN_THUONG: 'Khen thuong',
  KHOAN_TRU: 'Khoan tru',
}

function formatMoney(value?: number | null) {
  return `${Number(value ?? 0).toLocaleString('vi-VN')} VND`
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Chua co'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function MePayrollPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailPayroll, setDetailPayroll] = useState<Payroll | null>(null)
  const [data, setData] = useState<{ content: Payroll[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listMyPayroll({ keyword: keyword.trim() || undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc danh sach')
      setError(msg)
      toast.error('Tai danh sach that bai', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  const detailGroupedItems = useMemo(() => {
    const items = detailPayroll?.items ?? []
    return {
      PHU_CAP: items.filter((item) => item.loai === 'PHU_CAP'),
      KHEN_THUONG: items.filter((item) => item.loai === 'KHEN_THUONG'),
      KHOAN_TRU: items.filter((item) => item.loai === 'KHOAN_TRU'),
    }
  }, [detailPayroll])

  async function openDetail(id: number) {
    setDetailOpen(true)
    setDetailLoading(true)
    try {
      setDetailPayroll(await getPayrollDetail(id))
    } catch (e: any) {
      setDetailOpen(false)
      toast.error('Tai chi tiet that bai', String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc chi tiet luong'))
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Thong tin luong</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Cac ky thanh toan luong cua ban.
          </div>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          {loading ? 'Dang tai...' : 'Tai lai'}
        </button>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 320px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tim theo phuong thuc thanh toan..."
              style={{ maxWidth: 420 }}
            />
            <span className="pill">Tong: {data.totalElements}</span>
          </div>
          <div className="row">
            <button className="btn" disabled={!canPrev || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Truoc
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
                <th>ID</th>
                <th>Tong thu nhap</th>
                <th>Ngay thanh toan</th>
                <th>Phuong thuc</th>
                <th>Chi tiet</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    Khong co du lieu
                  </td>
                </tr>
              ) : (
                data.content.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td style={{ fontWeight: 900 }}>{formatMoney(p.tongThuNhap)}</td>
                    <td>{formatDateTime(p.ngayThanhToan)}</td>
                    <td>{p.phuongThucThanhToan}</td>
                    <td>
                      <button className="btn" style={{ padding: '8px 12px' }} onClick={() => void openDetail(p.id)}>
                        Chi tiet
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detailOpen ? (
        <div className="modalOverlay" onMouseDown={() => !detailLoading && setDetailOpen(false)}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()} style={{ maxWidth: 960 }}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Chi tiet bang luong</div>
                {detailPayroll ? (
                  <div className="muted" style={{ marginTop: 6 }}>
                    {detailPayroll.thangNam || 'Chua ro ky luong'}
                  </div>
                ) : null}
              </div>
              <button className="btn" onClick={() => setDetailOpen(false)} disabled={detailLoading}>
                Dong
              </button>
            </div>

            {detailLoading ? (
              <div className="muted">Dang tai chi tiet...</div>
            ) : detailPayroll ? (
              <div className="stack16">
                <div className="detailGrid">
                  <div>
                    <span className="muted">Ky cong</span>
                    <strong>{detailPayroll.thangNam || 'Chua ro'}</strong>
                  </div>
                  <div>
                    <span className="muted">Chuc vu</span>
                    <strong>{detailPayroll.tenChucVu || `ID: ${detailPayroll.chucVuId}`}</strong>
                  </div>
                  <div>
                    <span className="muted">Phuong thuc</span>
                    <strong>{detailPayroll.phuongThucThanhToan}</strong>
                  </div>
                  <div>
                    <span className="muted">Ngay thanh toan</span>
                    <strong>{formatDateTime(detailPayroll.ngayThanhToan)}</strong>
                  </div>
                  <div>
                    <span className="muted">Tong thu nhap</span>
                    <strong>{formatMoney(detailPayroll.tongThuNhap)}</strong>
                  </div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div style={{ fontWeight: 800, marginBottom: 10 }}>Cau phan tinh luong</div>
                  <div className="detailGrid">
                    <div>
                      <span className="muted">Luong co ban</span>
                      <strong>{formatMoney(detailPayroll.luongCoBan)}</strong>
                    </div>
                    <div>
                      <span className="muted">Luong theo ngay</span>
                      <strong>{formatMoney(detailPayroll.luongTheoNgay)}</strong>
                    </div>
                    <div>
                      <span className="muted">Cong goc</span>
                      <strong>{detailPayroll.soNgayCongGoc ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Nghi da duyet</span>
                      <strong>{detailPayroll.tongNgayNghiDaDuyet ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Tang ca da duyet</span>
                      <strong>{detailPayroll.tongNgayTangCaDaDuyet ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Cong tinh luong</span>
                      <strong>{detailPayroll.soNgayCongTinhLuong ?? 0}</strong>
                    </div>
                    <div>
                      <span className="muted">Luong cong thuong</span>
                      <strong>{formatMoney(detailPayroll.luongCongThuong)}</strong>
                    </div>
                    <div>
                      <span className="muted">Luong tang ca</span>
                      <strong>{formatMoney(detailPayroll.luongTangCa)}</strong>
                    </div>
                    <div>
                      <span className="muted">Tong phu cap</span>
                      <strong>{formatMoney(detailPayroll.tongPhuCap)}</strong>
                    </div>
                    <div>
                      <span className="muted">Tong khen thuong</span>
                      <strong>{formatMoney(detailPayroll.tongKhenThuong)}</strong>
                    </div>
                    <div>
                      <span className="muted">Tong khoan tru</span>
                      <strong>{formatMoney(detailPayroll.tongKhoanTru)}</strong>
                    </div>
                  </div>
                </div>

                {(['PHU_CAP', 'KHEN_THUONG', 'KHOAN_TRU'] as PayrollItemType[]).map((type) => (
                  <div key={type} className="card" style={{ padding: 14 }}>
                    <div style={{ fontWeight: 800, marginBottom: 10 }}>{itemTypeLabels[type]}</div>
                    {detailGroupedItems[type].length === 0 ? (
                      <div className="muted">Khong co du lieu</div>
                    ) : (
                      <div className="stack8">
                        {detailGroupedItems[type].map((item) => (
                          <div key={`${type}-${item.id ?? item.refId}`} className="taskItem">
                            <span>{item.tenMuc}</span>
                            <strong>{formatMoney(item.soTien)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="muted">Khong co du lieu chi tiet</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
