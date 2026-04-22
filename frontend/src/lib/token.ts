const ACCESS_TOKEN_KEY = 'qlns.accessToken'
const ROLE_KEY = 'qlns.role'
const USER_ID_KEY = 'qlns.userId'
const NHAN_VIEN_ID_KEY = 'qlns.nhanVienId'

export type AppRole = 'ADMIN' | 'MANAGER' | 'USER'

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function setAccessToken(token: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, token)
}

export function setSession(meta: { role: string; userId: number; nhanVienId: number }): void {
  // Backend role mapping currently returns: ADMIN / HR / EMPLOYEE
  const role: AppRole =
    meta.role === 'ADMIN' ? 'ADMIN' : meta.role === 'HR' ? 'MANAGER' : 'USER'
  localStorage.setItem(ROLE_KEY, role)
  localStorage.setItem(USER_ID_KEY, String(meta.userId))
  localStorage.setItem(NHAN_VIEN_ID_KEY, String(meta.nhanVienId))
}

export function getRole(): AppRole | null {
  const v = localStorage.getItem(ROLE_KEY)
  if (v === 'ADMIN' || v === 'MANAGER' || v === 'USER') return v
  return null
}

export function getUserId(): number | null {
  const v = localStorage.getItem(USER_ID_KEY)
  if (!v) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function getNhanVienId(): number | null {
  const v = localStorage.getItem(NHAN_VIEN_ID_KEY)
  if (!v) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function clearAccessToken(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
  localStorage.removeItem(USER_ID_KEY)
  localStorage.removeItem(NHAN_VIEN_ID_KEY)
}

