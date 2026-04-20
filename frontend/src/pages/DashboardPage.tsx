import { useEffect, useState } from 'react'
import { getHrmMe, getIdentityMe } from '../lib/authApi'

export function DashboardPage() {
  const [identityMe, setIdentityMe] = useState<any>(null)
  const [hrmMe, setHrmMe] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setError(null)
      try {
        const [a, b] = await Promise.all([getIdentityMe(), getHrmMe()])
        if (!mounted) return
        setIdentityMe(a)
        setHrmMe(b)
      } catch (e: any) {
        if (!mounted) return
        setError(String(e?.response?.data?.message ?? e?.message ?? 'Không gọi được API'))
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Dashboard</div>
          <div className="muted">
            Demo JWT flow: FE → Gateway → <code>identity-service</code> & <code>hrm-service</code>
          </div>
        </div>
      </div>

      {error ? (
        <div
          className="card"
          style={{
            borderColor: 'rgba(251,113,133,0.35)',
            background: 'rgba(251,113,133,0.08)',
            padding: 16,
            boxShadow: 'none',
          }}
        >
          <div style={{ fontWeight: 800 }}>Không load được dữ liệu</div>
          <div className="muted" style={{ marginTop: 6 }}>
            {error}
          </div>
        </div>
      ) : null}

      <div className="row" style={{ alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}>
        <div className="card" style={{ padding: 16, flex: '1 1 420px' }}>
          <div className="row spaceBetween" style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 800 }}>Identity</div>
            <div className="muted" style={{ fontSize: 13 }}>
              <code>GET /identity/me</code>
            </div>
          </div>
          <pre style={{ margin: 0, overflow: 'auto', color: 'var(--text)' }}>
            {JSON.stringify(identityMe, null, 2)}
          </pre>
        </div>

        <div className="card" style={{ padding: 16, flex: '1 1 420px' }}>
          <div className="row spaceBetween" style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 800 }}>HRM</div>
            <div className="muted" style={{ fontSize: 13 }}>
              <code>GET /hrm/me</code>
            </div>
          </div>
          <pre style={{ margin: 0, overflow: 'auto', color: 'var(--text)' }}>
            {JSON.stringify(hrmMe, null, 2)}
          </pre>
        </div>
      </div>

      <div className="card" style={{ padding: 16, background: 'rgba(255,255,255,0.05)', boxShadow: 'none' }}>
        <div style={{ fontWeight: 800 }}>Next</div>
        <div className="muted" style={{ marginTop: 6 }}>
          Bước tiếp theo mình sẽ làm menu HRM: Nhân viên, Phòng ban, Chức vụ, Hợp đồng, Lương… và wiring API CRUD.
        </div>
      </div>
    </div>
  )
}

