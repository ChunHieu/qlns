import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Contract } from '../lib/contractsApi'
import { employeeSignContract } from '../lib/contractsApi'
import { listMyContracts } from '../lib/selfHrmApi'
import { getContractStatusLabel } from '../lib/statusLabels'
import { useToast } from '../components/toast'
import { SignaturePad } from '../components/SignaturePad'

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

function isImageSource(value?: string | null): boolean {
  if (!value) return false
  const normalized = value.trim().toLowerCase()
  return normalized.startsWith('data:image/') || normalized.startsWith('http://') || normalized.startsWith('https://')
}

function renderSignaturePreview(label: string, value?: string | null) {
  if (!value) return <strong>-</strong>
  if (!isImageSource(value)) return <strong>{value}</strong>
  return (
    <div className="stack8">
      <img
        src={value}
        alt={label}
        style={{
          width: '100%',
          maxWidth: 240,
          minHeight: 90,
          objectFit: 'contain',
          border: '1px solid #dbe2ea',
          borderRadius: 10,
          background: '#fff',
          padding: 8,
        }}
      />
    </div>
  )
}

export function MeContractsPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: Contract[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })
  const [detailContract, setDetailContract] = useState<Contract | null>(null)
  const [signing, setSigning] = useState(false)
  const [employeeSignDate, setEmployeeSignDate] = useState('')
  const [employeeSignature, setEmployeeSignature] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listMyContracts({
        keyword: keyword.trim() || undefined,
        status: status || undefined,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách hợp đồng')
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

  function openDetail(contract: Contract) {
    setDetailContract(contract)
    setEmployeeSignDate(toDateInput(contract.ngayKyNhanVien) || toDateInput(new Date().toISOString()))
    setEmployeeSignature(contract.chuKyNhanVienUrl ?? '')
  }

  async function onEmployeeSign() {
    if (!detailContract) return
    if (!employeeSignature.trim()) {
      toast.error('Ký thất bại', 'Vui lòng ký trước khi xác nhận')
      return
    }
    setSigning(true)
    try {
      const saved = await employeeSignContract(detailContract.id, {
        chuKyNhanVienUrl: employeeSignature,
        ngayKyNhanVien: fromDateInput(employeeSignDate),
      })
      setDetailContract(saved)
      setEmployeeSignature(saved.chuKyNhanVienUrl ?? '')
      setEmployeeSignDate(toDateInput(saved.ngayKyNhanVien) || employeeSignDate)
      toast.success('Ký thành công', 'Hợp đồng đã được hoàn tất.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không thể ký hợp đồng')
      toast.error('Ký thất bại', msg)
    } finally {
      setSigning(false)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Hợp đồng của tôi</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Xem hợp đồng đã được công ty gửi và ký xác nhận ở bước cuối.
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
              placeholder="Tìm theo mã hợp đồng / mô tả..."
              style={{ maxWidth: 360 }}
            />
            <select
              className="input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(0)
              }}
              style={{ maxWidth: 220 }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="DRAFT">Nháp</option>
              <option value="COMPANY_SIGNED">Công ty đã ký</option>
              <option value="SENT_TO_EMPLOYEE">Chờ nhân viên ký</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="EXPIRED">Hết hạn</option>
              <option value="TERMINATED">Đã chấm dứt</option>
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

        {error ? <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>{error}</div> : null}

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Trạng thái</th>
                <th>Ngày ký</th>
                <th>Ngày hiệu lực</th>
                <th>Ngày kết thúc</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">Không có dữ liệu</td>
                </tr>
              ) : (
                data.content.map((contract) => (
                  <tr key={contract.id}>
                    <td style={{ fontWeight: 900 }}>{contract.maHopDong}</td>
                    <td>{getContractStatusLabel(contract.trangThai)}</td>
                    <td>{toDisplayDate(contract.ngayKy)}</td>
                    <td>{toDisplayDate(contract.ngayVaoLam)}</td>
                    <td>{toDisplayDate(contract.ngayKetThuc)}</td>
                    <td>
                      <button className="btn" onClick={() => openDetail(contract)}>
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detailContract ? (
        <div className="modalOverlay" onMouseDown={() => !signing && setDetailContract(null)}>
          <div className="card modalCard" style={{ maxWidth: 960 }} onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Chi tiết hợp đồng</div>
                <div className="muted" style={{ marginTop: 6 }}>
                  {detailContract.maHopDong} · {getContractStatusLabel(detailContract.trangThai)}
                </div>
              </div>
              <button className="btn" onClick={() => setDetailContract(null)} disabled={signing}>
                Đóng
              </button>
            </div>

            <div className="stack16 modalBody">
              <div className="detailGrid">
                <div><span className="muted">Ngày ký</span><strong>{toDisplayDate(detailContract.ngayKy)}</strong></div>
                <div><span className="muted">Ngày vào làm</span><strong>{toDisplayDate(detailContract.ngayVaoLam)}</strong></div>
                <div><span className="muted">Ngày kết thúc</span><strong>{toDisplayDate(detailContract.ngayKetThuc)}</strong></div>
                <div><span className="muted">Ngày gửi</span><strong>{toDisplayDate(detailContract.ngayGui)}</strong></div>
                <div><span className="muted">Địa điểm làm việc</span><strong>{detailContract.diaDiemLamViec || '-'}</strong></div>
                <div><span className="muted">File đã ký</span><strong>{detailContract.signedFileUrl || '-'}</strong></div>
              </div>

              <div
                className="card contractPreviewSurface"
                style={{
                  padding: 18,
                  background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
                  border: '1px solid #dbe2ea',
                }}
              >
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{ fontWeight: 900, fontSize: 22 }}>HỢP ĐỒNG LAO ĐỘNG</div>
                  <div className="contractPreviewMuted" style={{ marginTop: 6 }}>
                    Xác nhận của công ty và nhân viên
                  </div>
                </div>

                <div
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    padding: 14,
                    background: '#f8fafc',
                    lineHeight: 1.7,
                  }}
                >
                  <div style={{ fontWeight: 800, marginBottom: 8 }}>Nội dung hồ sơ</div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>
                    {detailContract.moTa?.trim() || 'Không có mô tả'}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginTop: 18 }}>
                  <div className="stack8" style={{ padding: 14, border: '1px solid #dbe2ea', borderRadius: 14 }}>
                    <div style={{ fontWeight: 800 }}>Bên công ty</div>
                    <div className="contractPreviewMuted">Đại diện</div>
                    <div style={{ fontWeight: 700 }}>{detailContract.nguoiKyAdmin || '-'}</div>
                    <div className="contractPreviewMuted">Ngày ký</div>
                    <div style={{ fontWeight: 700 }}>{toDisplayDate(detailContract.ngayKyAdmin)}</div>
                    <div className="contractPreviewMuted">Chữ ký công ty</div>
                    {renderSignaturePreview('Chữ ký công ty', detailContract.chuKyAdminUrl)}
                  </div>

                  <div className="stack8" style={{ padding: 14, border: '1px solid #dbe2ea', borderRadius: 14 }}>
                    <div style={{ fontWeight: 800 }}>Bên nhân viên</div>
                    <div className="contractPreviewMuted">Đại diện</div>
                    <div style={{ fontWeight: 700 }}>{detailContract.nguoiKyNhanVien || 'Chờ nhân viên xác nhận'}</div>
                    <div className="contractPreviewMuted">Ngày ký</div>
                    <input
                      className="input contractLightInput"
                      type="date"
                      value={employeeSignDate}
                      onChange={(e) => setEmployeeSignDate(e.target.value)}
                      disabled={signing || detailContract.trangThai !== 'SENT_TO_EMPLOYEE'}
                    />
                    <SignaturePad
                      label="Chữ ký nhân viên"
                      value={employeeSignature}
                      onChange={setEmployeeSignature}
                      disabled={signing || detailContract.trangThai !== 'SENT_TO_EMPLOYEE'}
                      light
                    />
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <button
                        className="btn btnPrimary"
                        onClick={() => void onEmployeeSign()}
                        disabled={signing || detailContract.trangThai !== 'SENT_TO_EMPLOYEE'}
                      >
                        {signing ? 'Đang ký...' : 'Xác nhận ký hợp đồng'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
