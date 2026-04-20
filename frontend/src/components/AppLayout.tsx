import { Outlet, useNavigate } from 'react-router-dom'
import { clearAccessToken } from '../lib/token'

export function AppLayout() {
  const nav = useNavigate()

  return (
    <div>
      <header
        style={{
          position: 'sticky',
          top: 0,
          backdropFilter: 'blur(10px)',
          background: 'rgba(11,16,32,0.65)',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          zIndex: 10,
        }}
      >
        <div className="container" style={{ padding: '14px 0' }}>
          <div className="row spaceBetween">
            <div className="row" style={{ gap: 10 }}>
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, var(--primary), var(--primary2))',
                  boxShadow: '0 0 0 4px rgba(110,231,255,0.12)',
                }}
              />
              <div style={{ fontWeight: 800, letterSpacing: 0.2 }}>QLNS</div>
              <div className="muted" style={{ fontSize: 13 }}>
                Gateway: <code>8080</code> • Identity: <code>9001</code> • HRM: <code>9002</code>
              </div>
            </div>
            <div className="row">
              <button
                className="btn"
                onClick={() => {
                  clearAccessToken()
                  nav('/login', { replace: true })
                }}
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '22px 0 48px' }}>
        <Outlet />
      </main>
    </div>
  )
}

