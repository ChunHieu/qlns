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

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Dashboard</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Chào mừng quay trở lại, đây là tổng quan nhân sự hôm nay.
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="card" style={{ borderColor: 'rgba(251,113,133,0.35)', background: 'rgba(251,113,133,0.08)', padding: 16 }}>
          <div style={{ fontWeight: 800 }}>Lỗi kết nối hệ thống</div>
          <div className="muted" style={{ marginTop: 4 }}>{error}</div>
        </div>
      ) : null}

      <div className="statsGrid">
        <div className="card statCard">
          <div className="statIcon" style={{ background: 'rgba(110, 231, 255, 0.12)', color: '#6ee7ff' }}>
            <IconUsers />
          </div>
          <div className="statInfo">
            <div className="statValue">{summary?.nhanVien ?? 0}</div>
            <div className="statLabel">Nhân sự</div>
          </div>
        </div>
        <div className="card statCard">
          <div className="statIcon" style={{ background: 'rgba(167, 139, 250, 0.12)', color: '#a78bfa' }}>
            <IconBriefcase />
          </div>
          <div className="statInfo">
            <div className="statValue">{summary?.phongBan ?? 0}</div>
            <div className="statLabel">Phòng ban</div>
          </div>
        </div>
        <div className="card statCard">
          <div className="statIcon" style={{ background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e' }}>
            <IconFileText />
          </div>
          <div className="statInfo">
            <div className="statValue">{summary?.hopDong ?? 0}</div>
            <div className="statLabel">Hợp đồng</div>
          </div>
        </div>
        <div className="card statCard">
          <div className="statIcon" style={{ background: 'rgba(251, 113, 133, 0.12)', color: '#fb7185' }}>
            <IconWallet />
          </div>
          <div className="statInfo">
            <div className="statValue">{(summary?.luong ?? 0).toLocaleString()}</div>
            <div className="statLabel">Quỹ lương (tr)</div>
          </div>
        </div>
      </div>

      <div className="dashboardLayout">
        <div className="card chartCard">
          <div className="chartHeader">
            <div style={{ fontWeight: 900 }}>Phân bổ nguồn lực</div>
            <div className="muted" style={{ fontSize: 12 }}>Dữ liệu thời gian thực</div>
          </div>
          <div className="barChart">
            <div className="barItem">
              <div className="barLabelRow">
                <span>Khen thưởng</span>
                <span>{summary?.khenThuong ?? 0}</span>
              </div>
              <div className="barTrack">
                <div className="barFill" style={{ width: `${Math.min(100, (summary?.khenThuong ?? 0) * 5)}%` }} />
              </div>
            </div>
            <div className="barItem">
              <div className="barLabelRow">
                <span>Công tác</span>
                <span>{summary?.congTac ?? 0}</span>
              </div>
              <div className="barTrack">
                <div className="barFill" style={{ width: `${Math.min(100, (summary?.congTac ?? 0) * 5)}%`, background: 'var(--primary2)' }} />
              </div>
            </div>
            <div className="barItem">
              <div className="barLabelRow">
                <span>Phụ cấp</span>
                <span>{summary?.phucap ?? 0}</span>
              </div>
              <div className="barTrack">
                <div className="barFill" style={{ width: `${Math.min(100, (summary?.phucap ?? 0) * 5)}%`, background: 'var(--ok)' }} />
              </div>
            </div>
            <div className="barItem">
              <div className="barLabelRow">
                <span>Khoản trừ</span>
                <span>{summary?.khoantru ?? 0}</span>
              </div>
              <div className="barTrack">
                <div className="barFill" style={{ width: `${Math.min(100, (summary?.khoantru ?? 0) * 5)}%`, background: 'var(--danger)' }} />
              </div>
            </div>
          </div>
        </div>

        <div className="stack16">
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 900, marginBottom: 12 }}>Trạng thái hệ thống</div>
            <div className="stack12">
              <div className="row spaceBetween">
                <div className="muted" style={{ fontSize: 13 }}>Identity Service</div>
                <div className="pill" style={{ borderColor: identityMe ? 'var(--ok)' : 'var(--danger)', color: identityMe ? 'var(--ok)' : 'var(--danger)', background: 'transparent' }}>
                  {identityMe ? 'Online' : 'Offline'}
                </div>
              </div>
              <div className="row spaceBetween">
                <div className="muted" style={{ fontSize: 13 }}>HRM Service</div>
                <div className="pill" style={{ borderColor: hrmMe ? 'var(--ok)' : 'var(--danger)', color: hrmMe ? 'var(--ok)' : 'var(--danger)', background: 'transparent' }}>
                  {hrmMe ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 900, marginBottom: 12 }}>Phiên đăng nhập</div>
            <div className="stack8" style={{ fontSize: 13 }}>
              <div className="row spaceBetween">
                <span className="muted">Người dùng:</span>
                <span style={{ fontWeight: 800 }}>{identityMe?.principal}</span>
              </div>
              <div className="row spaceBetween">
                <span className="muted">Vai trò:</span>
                <span className="pill">{hrmMe?.authorities?.[0]?.authority?.replace('ROLE_', '')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

