import { useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearAccessToken, getRole } from '../lib/token'
import { ToastProvider } from './toast'

function ChevronDown() {
  return (
    <svg className="navGroupChevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.5 9.5L12 15l5.5-5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M13 2L3 14H12L11 22L21 10H12L13 2Z"
        fill="url(#logo-grad)"
        stroke="url(#logo-grad)"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="logo-grad" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A78BFA" />
          <stop offset="1" stopColor="#6EE7FF" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function AppLayout() {
  const nav = useNavigate()
  const location = useLocation()
  const role = getRole()
  const section = useMemo(() => {
    if (location.pathname.startsWith('/hrm') || location.pathname.startsWith('/admin') || location.pathname.startsWith('/reports')) {
      return 'manage'
    }
    if (location.pathname.startsWith('/me')) return 'me'
    return 'root'
  }, [location.pathname])

  const [manageOpen, setManageOpen] = useState(section === 'manage')
  const [meOpen, setMeOpen] = useState(section === 'me')

  return (
    <ToastProvider>
    <div className="appShell">
      <aside className="sidebar">
        <div className="sidebarBrand">
          <IconLogo />
          <div style={{ fontWeight: 900, letterSpacing: 1, fontSize: 18, color: '#fff' }}>HRM PORTAL</div>
        </div>

        <nav className="sidebarNav">
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/dashboard" end>
            Dashboard
          </NavLink>

          {role === 'ADMIN' || role === 'MANAGER' ? (
            <>
              <div className="navSection">Quản lý</div>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/employees">
                Danh sách nhân viên
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/departments">
                Phòng ban
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/degrees">
                Bằng cấp
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/positions">
                Chức vụ
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/specializations"
              >
                Chuyên môn
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/education-levels"
              >
                Trình độ
              </NavLink>

              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/ethnicities"
              >
                Dân tộc
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/nationalities"
              >
                Quốc tịch
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/religions"
              >
                Tôn giáo
              </NavLink>

              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/payroll">
                Lương
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/allowances"
              >
                Phụ cấp
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/deductions"
              >
                Khoản trừ
              </NavLink>

              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/rewards">
                Khen thưởng
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/work-time">
                Thời gian làm việc
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/admin/users">
                Tài khoản người dùng
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/contracts">
                Hợp đồng
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/business-trips"
              >
                Lịch công tác
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/hrm/work-history"
              >
                Quá trình công tác
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/reports">
                Thống kê
              </NavLink>
            </>
          ) : null}

          {role === 'USER' ? (
            <>
              <div className="navSection">Cá nhân</div>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/me/profile">
                Thông tin cá nhân
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/me/payroll">
                Thông tin lương
              </NavLink>
              <NavLink
                className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                to="/me/business-trips"
              >
                Lịch công tác
              </NavLink>
              <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/me/account">
                Tài khoản
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="sidebarFooter">
          <button
            className="btn"
            onClick={() => {
              clearAccessToken()
              nav('/login', { replace: true })
            }}
            style={{ width: '100%' }}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      <div className="appMain">
        <header className="topbar">
          <div className="topbarInner">
            <div className="topbarTitle">Hệ thống Quản trị Nhân sự</div>
          </div>
        </header>

        <main className="mainContent">
          <Outlet />
        </main>
      </div>
    </div>
    </ToastProvider>
  )
}

