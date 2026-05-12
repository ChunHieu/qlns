import { useCallback, useEffect, useState } from 'react'
import { getHrmMe, getIdentityMe } from '../lib/authApi'
import { getReportsSummary, type ReportsSummary } from '../lib/reportsApi'

type MePayload = {
  principal?: string | number
  authorities?: Array<{ authority?: string }>
}

function IconUsers() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
  )
}

function IconBriefcase() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
  )
}

function IconFileText() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
  )
}

function IconWallet() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>
  )
}

export function DashboardPage() {
  const [identityMe, setIdentityMe] = useState<MePayload | null>(null)
  const [hrmMe, setHrmMe] = useState<MePayload | null>(null)
  const [summary, setSummary] = useState<ReportsSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [id, hrm, rep] = await Promise.all([
        getIdentityMe(),
        getHrmMe(),
        getReportsSummary()
      ])
      setIdentityMe(id as MePayload)
      setHrmMe(hrm as MePayload)
      setSummary(rep)
    } catch (e: any) {
      setError(String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // System Health calculation (mock logic)
  const healthScore = identityMe && hrmMe ? 98 : 0

  return (
    <div className="dashboardContainer">
      {/* Hero Section */}
      <div className="dashHero">
        <div className="row spaceBetween">
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>
              Xin chào, {identityMe?.principal || 'Admin'}!
            </h1>
            <p className="muted" style={{ fontSize: 16 }}>
              Hệ thống đang hoạt động ổn định. Bạn có <span style={{ color: 'var(--primary)', fontWeight: 800 }}>{summary?.nhanVien ?? 0}</span> nhân sự đang làm việc.
            </p>
          </div>
          <button className="btn btnPrimary" onClick={load} disabled={loading} style={{ height: 48, padding: '0 24px', borderRadius: 12 }}>
            {loading ? 'Đang cập nhật...' : 'Làm mới dữ liệu'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="card" style={{ borderColor: 'var(--danger)', background: 'rgba(251,113,133,0.05)', padding: 16 }}>
          <div style={{ fontWeight: 800, color: 'var(--danger)' }}>Lỗi kết nối dịch vụ</div>
          <p className="muted" style={{ marginTop: 4 }}>{error}</p>
        </div>
      ) : null}

      {/* Main Stats Grid */}
      <div className="statsGrid">
        <div className="glowCard">
          <div className="statGlow" style={{ background: 'rgba(110, 231, 255, 0.1)', color: 'var(--primary)' }}>
            <IconUsers />
          </div>
          <div className="statValueLarge">{summary?.nhanVien ?? 0}</div>
          <div className="statLabelSub">Tổng nhân sự</div>
        </div>

        <div className="glowCard">
          <div className="statGlow" style={{ background: 'rgba(167, 139, 250, 0.1)', color: '#a78bfa' }}>
            <IconBriefcase />
          </div>
          <div className="statValueLarge">{summary?.phongBan ?? 0}</div>
          <div className="statLabelSub">Phòng ban</div>
        </div>

        <div className="glowCard">
          <div className="statGlow" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--ok)' }}>
            <IconFileText />
          </div>
          <div className="statValueLarge">{summary?.hopDong ?? 0}</div>
          <div className="statLabelSub">Hợp đồng active</div>
        </div>

        <div className="glowCard">
          <div className="statGlow" style={{ background: 'rgba(251, 113, 133, 0.1)', color: 'var(--danger)' }}>
            <IconWallet />
          </div>
          <div className="statValueLarge">{(summary?.luong ?? 0).toLocaleString()}</div>
          <div className="statLabelSub">Tổng quỹ lương (tr)</div>
        </div>
      </div>

      <div className="dashboardLayout">
        {/* Resource Allocation */}
        <div className="card chartCard">
          <div className="chartHeader">
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 900 }}>Phân bổ tài nguyên</h2>
              <p className="muted" style={{ fontSize: 12 }}>Thống kê các chỉ số vận hành</p>
            </div>
            <div className="pill" style={{ background: 'rgba(110, 231, 255, 0.05)' }}>Theo tháng</div>
          </div>

          <div className="barChart">
            {[
              { label: 'Khen thưởng', val: summary?.khenThuong, color: 'var(--primary)' },
              { label: 'Công tác', val: summary?.congTac, color: 'var(--primary2)' },
              { label: 'Phụ cấp', val: summary?.phucap, color: 'var(--ok)' },
              { label: 'Khoản trừ', val: summary?.khoantru, color: 'var(--danger)' },
            ].map((item) => (
              <div key={item.label} className="barItem">
                <div className="barLabelRow">
                  <span>{item.label}</span>
                  <span style={{ color: item.color }}>{item.val ?? 0} bản ghi</span>
                </div>
                <div className="barTrack">
                  <div className="barFill" style={{ width: `${Math.min(100, (item.val ?? 0) * 10)}%`, background: item.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Health & Activity */}
        <div className="stack20">
          <div className="statusCard">
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20 }}>Sức khỏe hệ thống</h2>
            <div className="progressCircle">
              <svg viewBox="0 0 140 140">
                <circle className="circleBg" cx="70" cy="70" r="65" />
                <circle 
                  className="circleVal" 
                  cx="70" 
                  cy="70" 
                  r="65" 
                  style={{ strokeDashoffset: 408 - (408 * healthScore) / 100 }}
                />
              </svg>
              <div className="progressLabel">
                <div style={{ fontSize: 28, fontWeight: 900 }}>{healthScore}%</div>
                <div className="muted" style={{ fontSize: 10, textTransform: 'uppercase' }}>Ổn định</div>
              </div>
            </div>
            <div className="stack12" style={{ marginTop: 20 }}>
              <div className="row spaceBetween">
                <span className="muted" style={{ fontSize: 13 }}>Dịch vụ HRM</span>
                <span className="row" style={{ gap: 6, color: hrmMe ? 'var(--ok)' : 'var(--danger)', fontSize: 13, fontWeight: 700 }}>
                  <div className="statusIndicator" style={{ color: hrmMe ? 'var(--ok)' : 'var(--danger)' }} />
                  {hrmMe ? 'Mượt mà' : 'Gián đoạn'}
                </span>
              </div>
              <div className="row spaceBetween">
                <span className="muted" style={{ fontSize: 13 }}>Dịch vụ Identity</span>
                <span className="row" style={{ gap: 6, color: identityMe ? 'var(--ok)' : 'var(--danger)', fontSize: 13, fontWeight: 700 }}>
                  <div className="statusIndicator" style={{ color: identityMe ? 'var(--ok)' : 'var(--danger)' }} />
                  {identityMe ? 'Mượt mà' : 'Gián đoạn'}
                </span>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 24, borderRadius: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 900, marginBottom: 16 }}>Hoạt động gần đây</h2>
            <div className="activityList">
              <div className="activityItem">
                <div className="activityIcon"><IconUsers /></div>
                <div className="activityContent">
                  <div className="activityTitle">Cập nhật hồ sơ nhân sự</div>
                  <div className="activityTime">2 phút trước</div>
                </div>
              </div>
              <div className="activityItem">
                <div className="activityIcon" style={{ color: 'var(--ok)', background: 'rgba(34, 197, 94, 0.1)' }}><IconFileText /></div>
                <div className="activityContent">
                  <div className="activityTitle">Ký hợp đồng mới: HD-2024</div>
                  <div className="activityTime">1 giờ trước</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


