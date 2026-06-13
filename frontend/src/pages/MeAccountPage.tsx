import { useCallback, useEffect, useState } from 'react'
import { changeMyPassword, getMyAccount, type MyAccount } from '../lib/authApi'
import { useToast } from '../components/toast'

export function MeAccountPage() {
  const toast = useToast()
  const [account, setAccount] = useState<MyAccount | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setAccount(await getMyAccount())
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được tài khoản')
      setError(msg)
      toast.error('Tải tài khoản thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  async function onChangePassword() {
    setSaving(true)
    setError(null)
    try {
      await changeMyPassword(currentPassword, newPassword)
      toast.success('Đã đổi mật khẩu', 'Vui lòng đăng nhập lại nếu cần.')
      setCurrentPassword('')
      setNewPassword('')
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Đổi mật khẩu thất bại')
      setError(msg)
      toast.error('Đổi mật khẩu thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Tài khoản</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Thông tin đăng nhập và đổi mật khẩu.
          </div>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          {loading ? 'Đang tải...' : 'Tải lại'}
        </button>
      </div>

      {error ? (
        <div className="muted" style={{ color: 'rgba(251,113,133,0.95)' }}>
          {error}
        </div>
      ) : null}

      {account ? (
        <div className="card" style={{ padding: 16 }}>
          <div className="stack12">
            <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
              <div className="stack8" style={{ flex: '1 1 240px' }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  Tên đăng nhập
                </div>
                <div style={{ fontWeight: 900 }}>{account.tenDangNhap}</div>
              </div>
              <div className="stack8" style={{ flex: '1 1 240px' }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  Nhân viên (ID)
                </div>
                <div>{account.nhanVienId}</div>
              </div>
              <div className="stack8" style={{ flex: '1 1 240px' }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  Quyền (mã)
                </div>
                <div>{account.quyen}</div>
              </div>
            </div>
            <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
              <div className="stack8" style={{ flex: '1 1 280px' }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  Email (tham chiếu)
                </div>
                <div>{account.emailId ?? '—'}</div>
              </div>
              <div className="stack8" style={{ flex: '1 1 200px' }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  SĐT (tham chiếu)
                </div>
                <div>{account.sdtId ?? '—'}</div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 900, marginBottom: 12 }}>Đổi mật khẩu</div>
        <div className="stack12" style={{ maxWidth: 480 }}>
          <div className="stack8">
            <label className="muted" style={{ fontSize: 13 }}>
              Mật khẩu hiện tại
            </label>
            <input
              className="input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div className="stack8">
            <label className="muted" style={{ fontSize: 13 }}>
              Mật khẩu mới (tối thiểu 6 ký tự)
            </label>
            <input
              className="input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <button className="btn btnPrimary" onClick={onChangePassword} disabled={saving || !currentPassword || !newPassword}>
            {saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
          </button>
        </div>
      </div>
    </div>
  )
}

