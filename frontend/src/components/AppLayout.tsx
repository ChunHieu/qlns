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
          <div className="brandDot" />
          <div style={{ fontWeight: 900, letterSpacing: 0.2 }}>QLNS</div>
        </div>

        <nav className="sidebarNav">
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/dashboard" end>
            Dashboard
          </NavLink>

          {role === 'ADMIN' || role === 'MANAGER' ? (
            <div className="navGroup">
              <button
                className="navGroupHeader"
                data-open={manageOpen ? 'true' : 'false'}
                onClick={() => setManageOpen((v) => !v)}
                type="button"
              >
                <span>Quản lý</span>
                <ChevronDown />
              </button>
              {manageOpen ? (
                <div className="navGroupBody">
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

                  {role === 'ADMIN' || role === 'MANAGER' ? (
                    <>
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
                    </>
                  ) : null}

                  <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/payroll">
                    Lương
                  </NavLink>
                  {role === 'ADMIN' || role === 'MANAGER' ? (
                    <>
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
                    </>
                  ) : null}

                  <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/rewards">
                    Khen thưởng
                  </NavLink>
                  <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/work-time">
                    Thời gian làm việc
                  </NavLink>
                  {role === 'ADMIN' || role === 'MANAGER' ? (
                    <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/admin/users">
                      Tài khoản người dùng
                    </NavLink>
                  ) : null}
                  <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/hrm/contracts">
                    Hợp đồng
                  </NavLink>
                  <NavLink
                    className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`}
                    to="/hrm/business-trips"
                  >
                    Lịch công tác
                  </NavLink>
                  <NavLink className={({ isActive }) => `navItem navItemSmall ${isActive ? 'active' : ''}`} to="/reports">
                    Thống kê
                  </NavLink>
                </div>
              ) : null}
            </div>
          ) : null}

          {role === 'USER' ? (
            <div className="navGroup">
              <button
                className="navGroupHeader"
                data-open={meOpen ? 'true' : 'false'}
                onClick={() => setMeOpen((v) => !v)}
                type="button"
              >
                <span>Cá nhân</span>
                <ChevronDown />
              </button>
              {meOpen ? (
                <div className="navGroupBody">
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
                </div>
              ) : null}
            </div>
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
            <div className="topbarTitle">Hệ thống quản lý nhân sự</div>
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

