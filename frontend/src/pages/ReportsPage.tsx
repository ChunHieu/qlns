import { useCallback, useEffect, useState } from 'react'
import { getReportsSummary, type ReportsSummary } from '../lib/reportsApi'
import { useToast } from '../components/toast'

const labels: Record<keyof ReportsSummary, string> = {
  nhanVien: 'Nhân viên',
  phongBan: 'Phòng ban',
  chucVu: 'Chức vụ',
  hopDong: 'Hợp đồng',
  congTac: 'Công tác',
  luong: 'Bản ghi lương',
  khenThuong: 'Khen thưởng',
  phucap: 'Phụ cấp',
  khoantru: 'Khoản trừ',
}

export function ReportsPage() {
  const toast = useToast()
  const [data, setData] = useState<ReportsSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await getReportsSummary())
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được thống kê')
      setError(msg)
      toast.error('Tải thống kê thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  const keys = Object.keys(labels) as (keyof ReportsSummary)[]

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Thống kê</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Số lượng bản ghi theo các danh mục chính trong hệ thống.
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="muted" style={{ color: 'rgba(251,113,133,0.95)' }}>
          {error}
        </div>
      ) : null}

      <div className="row" style={{ alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}>
        {data
          ? keys.map((k) => (
              <div key={k} className="card" style={{ padding: 16, flex: '1 1 200px', minWidth: 180 }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  {labels[k]}
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, marginTop: 8 }}>{data[k].toLocaleString('vi-VN')}</div>
              </div>
            ))
          : !error && (
              <div className="card muted" style={{ padding: 16 }}>
                {loading ? 'Đang tải...' : 'Không có dữ liệu'}
              </div>
            )}
      </div>
    </div>
  )
}

