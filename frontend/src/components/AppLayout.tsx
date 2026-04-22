import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearAccessToken } from '../lib/token'

export function AppLayout() {
  const nav = useNavigate()

  return (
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

          <div className="navSection">Nhân sự</div>
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/hrm/employees">
            Nhân viên
          </NavLink>
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/hrm/departments">
            Phòng ban
          </NavLink>
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/hrm/positions">
            Chức vụ
          </NavLink>
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/hrm/contracts">
            Hợp đồng
          </NavLink>
          <NavLink className={({ isActive }) => `navItem ${isActive ? 'active' : ''}`} to="/hrm/payroll">
            Lương
          </NavLink>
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
  )
}

