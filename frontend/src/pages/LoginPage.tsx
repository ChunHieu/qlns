import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { login } from '../lib/authApi'
import { setAccessToken } from '../lib/token'

type LocationState = { from?: string } | null

export function LoginPage() {
  const nav = useNavigate()
  const location = useLocation()
  const from = (location.state as LocationState)?.from ?? '/dashboard'

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canSubmit = useMemo(() => username.trim() && password.trim(), [username, password])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await login(username.trim(), password)
      setAccessToken(res.accessToken)
      nav(from, { replace: true })
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.message ?? 'Login thất bại'
      setError(String(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container" style={{ padding: '56px 0' }}>
      <div
        className="card"
        style={{
          maxWidth: 520,
          margin: '0 auto',
          padding: 22,
        }}
      >
        <div className="stack12" style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 700, letterSpacing: 0.6 }}>
            QLNS • Identity Service
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.12 }}>Đăng nhập</div>
          <div className="muted">
            FE gọi Gateway <code>{import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'}</code> →{' '}
            <code>/identity/auth/login</code>
          </div>
        </div>

        <form className="stack12" onSubmit={onSubmit}>
          <div className="stack8">
            <label className="muted" style={{ fontSize: 13 }}>
              Tên đăng nhập (DB: <code>NguoiDung.TenDangNhap</code>)
            </label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: Nguyễn Trọng Lễ"
              autoComplete="username"
            />
          </div>

          <div className="stack8">
            <label className="muted" style={{ fontSize: 13 }}>
              Mật khẩu (DB: BCrypt trong <code>NguoiDung.MatKhau</code>)
            </label>
            <input
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              type="password"
              autoComplete="current-password"
            />
          </div>

          {error ? (
            <div
              className="card"
              style={{
                borderColor: 'rgba(251,113,133,0.35)',
                background: 'rgba(251,113,133,0.08)',
                padding: 12,
                boxShadow: 'none',
              }}
            >
              <div style={{ fontWeight: 700, color: 'rgba(255,255,255,0.92)' }}>Lỗi</div>
              <div className="muted" style={{ marginTop: 4 }}>
                {error}
              </div>
            </div>
          ) : null}

          <button className="btn btnPrimary" disabled={!canSubmit || loading} type="submit">
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>

          <div className="muted" style={{ fontSize: 13 }}>
            Tip: nếu bạn chưa có mật khẩu rõ ràng trong DB seed, mình sẽ thêm endpoint seed/reset password cho dev.
          </div>
        </form>
      </div>
    </div>
  )
}

