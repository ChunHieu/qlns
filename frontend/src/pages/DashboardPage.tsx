import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getIdentityMe } from '../lib/authApi'
import { getReportsSummary, type ReportsSummary } from '../lib/reportsApi'
import { getServicesHealth, type ServiceHealth } from '../lib/healthApi'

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
  const navigate = useNavigate()
  const [identityMe, setIdentityMe] = useState<MePayload | null>(null)
  const [summary, setSummary] = useState<ReportsSummary | null>(null)
  const [services, setServices] = useState<ServiceHealth[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [id, rep, health] = await Promise.all([
        getIdentityMe().catch(() => null),
        getReportsSummary().catch(() => null),
        getServicesHealth(),
      ])
      setIdentityMe(id as MePayload | null)
      if (rep) setSummary(rep)
      setServices(health)
    } catch (e: any) {
      setError(String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // System Health = tỉ lệ service có status UP (qua /actuator/health của từng service)
  const upCount = services.filter((s) => s.status === 'UP').length
  const healthScore = services.length === 0 ? 0 : Math.round((upCount / services.length) * 100)
  const healthLabel = healthScore === 100 ? 'Ổn định' : healthScore >= 50 ? 'Suy giảm' : 'Sự cố'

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
        <div
          className="glowCard"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/hrm/employees')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/hrm/employees') } }}
          title="Xem danh sách nhân viên"
          style={{ cursor: 'pointer' }}
        >
          <div className="statGlow" style={{ background: 'rgba(110, 231, 255, 0.1)', color: 'var(--primary)' }}>
            <IconUsers />
          </div>
          <div className="statValueLarge">{summary?.nhanVien ?? 0}</div>
          <div className="statLabelSub">Tổng nhân sự</div>
        </div>

        <div
          className="glowCard"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/hrm/departments')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/hrm/departments') } }}
          title="Xem danh sách phòng ban"
          style={{ cursor: 'pointer' }}
        >
          <div className="statGlow" style={{ background: 'rgba(167, 139, 250, 0.1)', color: '#a78bfa' }}>
            <IconBriefcase />
          </div>
          <div className="statValueLarge">{summary?.phongBan ?? 0}</div>
          <div className="statLabelSub">Phòng ban</div>
        </div>

        <div
          className="glowCard"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/hrm/contracts')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/hrm/contracts') } }}
          title="Xem danh sách hợp đồng"
          style={{ cursor: 'pointer' }}
        >
          <div className="statGlow" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--ok)' }}>
            <IconFileText />
          </div>
          <div className="statValueLarge">{summary?.hopDong ?? 0}</div>
          <div className="statLabelSub">Hợp đồng active</div>
        </div>

        <div
          className="glowCard"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/hrm/payroll')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/hrm/payroll') } }}
          title="Xem bảng lương"
          style={{ cursor: 'pointer' }}
        >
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
                <div className="muted" style={{ fontSize: 10, textTransform: 'uppercase' }}>{healthLabel}</div>
              </div>
            </div>
            <div className="stack12" style={{ marginTop: 20 }}>
              {services.length === 0 ? (
                <div className="muted" style={{ fontSize: 13 }}>Đang kiểm tra trạng thái...</div>
              ) : (
                services.map((s) => {
                  const ok = s.status === 'UP'
                  return (
                    <div key={s.key} className="row spaceBetween">
                      <span className="muted" style={{ fontSize: 13 }}>{s.label}</span>
                      <span
                        className="row"
                        style={{ gap: 6, color: ok ? 'var(--ok)' : 'var(--danger)', fontSize: 13, fontWeight: 700 }}
                        title={s.detail ? `Trạng thái: ${s.detail}` : undefined}
                      >
                        <div className="statusIndicator" style={{ color: ok ? 'var(--ok)' : 'var(--danger)' }} />
                        {ok ? 'Mượt mà' : 'Gián đoạn'}
                      </span>
                    </div>
                  )
                })
              )}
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


