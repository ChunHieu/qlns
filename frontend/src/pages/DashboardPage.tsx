import { useCallback, useEffect, useMemo, useState } from 'react'
import { getHrmMe, getIdentityMe } from '../lib/authApi'

type MePayload = {
  principal?: string | number
  authorities?: Array<{ authority?: string }>
}

export function DashboardPage() {
  const [identityMe, setIdentityMe] = useState<MePayload | null>(null)
  const [hrmMe, setHrmMe] = useState<MePayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [a, b] = await Promise.all([getIdentityMe(), getHrmMe()])
      setIdentityMe(a as MePayload)
      setHrmMe(b as MePayload)
    } catch (e: any) {
      setError(String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const identityAuthorities = useMemo(() => {
    return (identityMe?.authorities ?? [])
      .map((a) => a?.authority)
      .filter(Boolean) as string[]
  }, [identityMe])

  const hrmAuthorities = useMemo(() => {
    return (hrmMe?.authorities ?? []).map((a) => a?.authority).filter(Boolean) as string[]
  }, [hrmMe])

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Dashboard</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Tổng quan hệ thống và thông tin đăng nhập.
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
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
          <div style={{ fontWeight: 900, marginBottom: 10 }}>Tài khoản</div>
          <div className="stack8">
            <div className="row spaceBetween">
              <div className="muted">User ID</div>
              <div style={{ fontWeight: 800 }}>{identityMe?.principal ?? '—'}</div>
            </div>
            <div className="row spaceBetween">
              <div className="muted">Quyền (Identity)</div>
              <div style={{ fontWeight: 800 }}>{identityAuthorities[0] ?? '—'}</div>
            </div>
            <div className="row spaceBetween">
              <div className="muted">Quyền (HRM)</div>
              <div style={{ fontWeight: 800 }}>{hrmAuthorities[0] ?? '—'}</div>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 16, flex: '1 1 420px' }}>
          <div style={{ fontWeight: 900, marginBottom: 10 }}>Trạng thái dịch vụ</div>
          <div className="stack8">
            <div className="row spaceBetween">
              <div className="muted">Identity</div>
              <div style={{ fontWeight: 800 }}>{identityMe ? 'Kết nối' : '—'}</div>
            </div>
            <div className="row spaceBetween">
              <div className="muted">HRM</div>
              <div style={{ fontWeight: 800 }}>{hrmMe ? 'Kết nối' : '—'}</div>
            </div>
            <div className="row spaceBetween">
              <div className="muted">Dữ liệu</div>
              <div className="muted" style={{ fontSize: 13 }}>
                {loading ? 'Đang đồng bộ...' : 'Sẵn sàng'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

