import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getIdentityMe, getMyAccount, type MyAccount } from '../lib/authApi'
import { getReportsOverview, type ReportsOverview } from '../lib/reportsApi'
import { getServicesHealth, type ServiceHealth } from '../lib/healthApi'
import { getRole } from '../lib/token'
import { getMyEmployee, listMyBusinessTrips, listMyPayroll } from '../lib/selfHrmApi'
import type { Employee } from '../lib/employeesApi'
import type { Payroll } from '../lib/payrollApi'
import type { BusinessTrip } from '../lib/businessTripsApi'
import { useToast } from '../components/toast'

type MePayload = { principal?: string | number }

function IconUsers() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
}
function IconBriefcase() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/></svg>
}
function IconFileText() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
}
function IconWallet() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/></svg>
}

function formatDate(v?: string | null): string {
  if (!v) return '—'
  return new Date(v).toLocaleDateString('vi-VN')
}

export function DashboardPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const role = getRole()
  const isUser = role === 'USER'
  const isAdmin = role === 'ADMIN'

  const [identityMe, setIdentityMe] = useState<MePayload | null>(null)
  const [overview, setOverview] = useState<ReportsOverview | null>(null)
  const [services, setServices] = useState<ServiceHealth[]>([])
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [account, setAccount] = useState<MyAccount | null>(null)
  const [latestPayroll, setLatestPayroll] = useState<Payroll | null>(null)
  const [upcomingTrips, setUpcomingTrips] = useState<BusinessTrip[]>([])
  const [loading, setLoading] = useState(false)
  const greetingName = employee?.tenNv || String(identityMe?.principal || (isUser ? 'Nhân viên' : 'Admin'))

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [id, emp] = await Promise.all([getIdentityMe().catch(() => null), getMyEmployee().catch(() => null)])
      setIdentityMe(id as MePayload | null)
      setEmployee(emp)
      if (isUser) {
        const [acc, payrollPage, tripPage] = await Promise.all([
          getMyAccount(),
          listMyPayroll({ page: 0, size: 1 }),
          listMyBusinessTrips({ page: 0, size: 5, status: false }),
        ])
        setAccount(acc)
        setLatestPayroll(payrollPage.content[0] ?? null)
        setUpcomingTrips(tripPage.content)
      } else {
        const rep = await getReportsOverview()
        setOverview(rep)
        if (isAdmin) {
          const health = await getServicesHealth()
          setServices(health)
        } else {
          setServices([])
        }
      }
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu dashboard')
      toast.error('Tải dữ liệu thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [isUser, toast])

  useEffect(() => {
    void load()
  }, [load])

  if (isUser) {
    return (
      <div className="dashboardContainer">
        <div className="dashHero">
          <div className="row spaceBetween">
            <div>
              <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Xin chào, {greetingName}!</h1>
              <p className="muted" style={{ fontSize: 16 }}>Tổng quan thông tin cá nhân và công việc của bạn.</p>
            </div>
            <button className="btn btnPrimary" onClick={load} disabled={loading} style={{ height: 48, padding: '0 24px', borderRadius: 12 }}>
              {loading ? 'Đang cập nhật...' : 'Làm mới dữ liệu'}
            </button>
          </div>
        </div>

        <div className="statsGrid">
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/profile')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(110,231,255,.1)', color: 'var(--primary)' }}><IconUsers /></div>
            <div className="statValueLarge">{employee?.maNv ?? '—'}</div>
            <div className="statLabelSub">{employee?.tenNv ?? 'Thông tin cá nhân'}</div>
          </div>
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/payroll')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(251,113,133,.1)', color: 'var(--danger)' }}><IconWallet /></div>
            <div className="statValueLarge">{Math.round((latestPayroll?.tongThuNhap ?? 0) / 1_000_000).toLocaleString('vi-VN')}</div>
            <div className="statLabelSub">Thực lĩnh gần nhất (triệu)</div>
          </div>
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/business-trips')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(34,197,94,.1)', color: 'var(--ok)' }}><IconBriefcase /></div>
            <div className="statValueLarge">{upcomingTrips.length}</div>
            <div className="statLabelSub">Lịch công tác chưa hoàn thành</div>
          </div>
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/account')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(167,139,250,.1)', color: '#a78bfa' }}><IconFileText /></div>
            <div className="statValueLarge">{account?.tenDangNhap ?? '—'}</div>
            <div className="statLabelSub">Tai khoan dang nhap</div>
          </div>
        </div>

        <div className="dashboardLayout">
          <div className="card chartCard">
            <div className="chartHeader">
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 900 }}>Lương gần nhất</h2>
                <p className="muted" style={{ fontSize: 12 }}>Thông tin kỳ lương mới nhất của bạn</p>
              </div>
            </div>
            <div className="stack12">
              <div className="row spaceBetween"><span className="muted">Ngay thanh toan</span><strong>{formatDate(latestPayroll?.ngayThanhToan)}</strong></div>
              <div className="row spaceBetween"><span className="muted">Tong thu nhap</span><strong>{(latestPayroll?.tongThuNhap ?? 0).toLocaleString('vi-VN')}</strong></div>
              <div className="row spaceBetween"><span className="muted">Phuong thuc</span><strong>{latestPayroll?.phuongThucThanhToan ?? '—'}</strong></div>
            </div>
          </div>
          <div className="stack20">
            <div className="statusCard">
              <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20 }}>Lịch công tác sắp tới</h2>
              <div className="stack12">
                {upcomingTrips.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>Khong co lich cong tac chua hoan thanh.</div>
                ) : (
                  upcomingTrips.map((t) => (
                    <div key={t.id} className="row spaceBetween">
                      <span className="muted" style={{ fontSize: 13 }}>{t.diaDiem}</span>
                      <strong style={{ fontSize: 13 }}>{formatDate(t.ngayBatDau)} - {formatDate(t.ngayKetThuc)}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="card" style={{ padding: 24, borderRadius: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 900, marginBottom: 16 }}>Thông tin tài khoản</h2>
              <div className="stack12">
                <div className="row spaceBetween"><span className="muted">Username</span><strong>{account?.tenDangNhap ?? '—'}</strong></div>
                <div className="row spaceBetween"><span className="muted">Ma quyen</span><strong>{account?.quyen ?? '—'}</strong></div>
                <div className="row spaceBetween"><span className="muted">Nhan vien ID</span><strong>{account?.nhanVienId ?? '—'}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const summary = overview?.summary
  const upCount = services.filter((s) => s.status === 'UP').length
  const healthScore = services.length === 0 ? 0 : Math.round((upCount / services.length) * 100)
  const healthLabel = healthScore === 100 ? 'On dinh' : healthScore >= 50 ? 'Suy giam' : 'Su co'
  const resourceItems = useMemo(
    () => [
      { label: 'Khen thuong', val: summary?.khenThuong ?? 0, color: 'var(--primary)' },
      { label: 'Cong tac', val: summary?.congTac ?? 0, color: 'var(--primary2)' },
      { label: 'Phu cap', val: summary?.phucap ?? 0, color: 'var(--ok)' },
      { label: 'Khoan tru', val: summary?.khoantru ?? 0, color: 'var(--danger)' },
    ],
    [summary]
  )
  const maxResource = Math.max(1, ...resourceItems.map((x) => x.val))

  return (
    <div className="dashboardContainer">
      <div className="dashHero">
        <div className="row spaceBetween">
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Xin chào, {greetingName}!</h1>
            <p className="muted" style={{ fontSize: 16 }}>
              Hệ thống đang vận hành. Hiện có <span style={{ color: 'var(--primary)', fontWeight: 800 }}>{summary?.nhanVien ?? 0}</span> nhân sự.
            </p>
          </div>
          <button className="btn btnPrimary" onClick={load} disabled={loading} style={{ height: 48, padding: '0 24px', borderRadius: 12 }}>
            {loading ? 'Đang cập nhật...' : 'Làm mới dữ liệu'}
          </button>
        </div>
      </div>

      <div className="statsGrid">
        <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/employees')} style={{ cursor: 'pointer' }}><div className="statGlow" style={{ background: 'rgba(110, 231, 255, 0.1)', color: 'var(--primary)' }}><IconUsers /></div><div className="statValueLarge">{summary?.nhanVien ?? 0}</div><div className="statLabelSub">Tổng nhân sự</div></div>
        <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/departments')} style={{ cursor: 'pointer' }}><div className="statGlow" style={{ background: 'rgba(167, 139, 250, 0.1)', color: '#a78bfa' }}><IconBriefcase /></div><div className="statValueLarge">{summary?.phongBan ?? 0}</div><div className="statLabelSub">Phòng ban</div></div>
        <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/contracts')} style={{ cursor: 'pointer' }}><div className="statGlow" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--ok)' }}><IconFileText /></div><div className="statValueLarge">{overview?.hopDongDangHieuLuc ?? 0}</div><div className="statLabelSub">Hợp đồng hiệu lực</div></div>
        <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/payroll')} style={{ cursor: 'pointer' }}><div className="statGlow" style={{ background: 'rgba(251, 113, 133, 0.1)', color: 'var(--danger)' }}><IconWallet /></div><div className="statValueLarge">{Math.round((overview?.quyLuongThangNay ?? 0) / 1_000_000).toLocaleString('vi-VN')}</div><div className="statLabelSub">Quỹ lương tháng này (triệu)</div></div>
      </div>

      <div className="dashboardLayout">
        <div className="card chartCard">
          <div className="chartHeader"><div><h2 style={{ fontSize: 18, fontWeight: 900 }}>Phân bổ tài nguyên</h2><p className="muted" style={{ fontSize: 12 }}>Theo tổng số bản ghi hiện có</p></div><div className="pill" style={{ background: 'rgba(110, 231, 255, 0.05)' }}>Tổng quan</div></div>
          <div className="barChart">
            {resourceItems.map((item) => (
              <div key={item.label} className="barItem">
                <div className="barLabelRow"><span>{item.label}</span><span style={{ color: item.color }}>{item.val} bản ghi</span></div>
                <div className="barTrack"><div className="barFill" style={{ width: `${Math.round((item.val / maxResource) * 100)}%`, background: item.color }} /></div>
              </div>
            ))}
          </div>
        </div>

        <div className="stack20">
          {isAdmin ? (
            <div className="statusCard">
              <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20 }}>Sức khỏe hệ thống</h2>
              <div className="progressCircle">
                <svg viewBox="0 0 140 140"><circle className="circleBg" cx="70" cy="70" r="65" /><circle className="circleVal" cx="70" cy="70" r="65" style={{ strokeDashoffset: 408 - (408 * healthScore) / 100 }} /></svg>
                <div className="progressLabel"><div style={{ fontSize: 28, fontWeight: 900 }}>{healthScore}%</div><div className="muted" style={{ fontSize: 10, textTransform: 'uppercase' }}>{healthLabel}</div></div>
              </div>
              <div className="stack12" style={{ marginTop: 20 }}>
                {services.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Đang kiểm tra trạng thái...</div> : services.map((s) => {
                  const ok = s.status === 'UP'
                  return <div key={s.key} className="row spaceBetween"><span className="muted" style={{ fontSize: 13 }}>{s.label}</span><span className="row" style={{ gap: 6, color: ok ? 'var(--ok)' : 'var(--danger)', fontSize: 13, fontWeight: 700 }}><div className="statusIndicator" style={{ color: ok ? 'var(--ok)' : 'var(--danger)' }} />{ok ? 'Mượt mà' : 'Gián đoạn'}</span></div>
                })}
              </div>
            </div>
          ) : null}
          <div className="card" style={{ padding: 24, borderRadius: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 900, marginBottom: 16 }}>Chi so hop dong</h2>
            <div className="stack12">
              <div className="row spaceBetween"><span className="muted">Đang hiệu lực</span><strong>{overview?.hopDongDangHieuLuc ?? 0}</strong></div>
              <div className="row spaceBetween"><span className="muted">Sắp hết hạn (30 ngày)</span><strong>{overview?.hopDongSapHetHan30Ngay ?? 0}</strong></div>
              <div className="row spaceBetween"><span className="muted">Đã hết hạn</span><strong>{overview?.hopDongHetHan ?? 0}</strong></div>
              <div className="row spaceBetween"><span className="muted">Bảng lương tháng này</span><strong>{overview?.banGhiLuongThangNay ?? 0}</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
