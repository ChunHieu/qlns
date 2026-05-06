import { api } from './api'

export type LoginResponse = {
  accessToken: string
  role: string
  userId: number
  nhanVienId: number
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await api.post<LoginResponse>('/identity/auth/login', { username, password })
  return res.data
}

export async function devSetPassword(username: string, newPassword: string, devKey: string): Promise<void> {
  await api.post(
    '/identity/auth/dev/set-password',
    { username, newPassword },
    { headers: { 'X-Dev-Key': devKey } },
  )
}

export async function getIdentityMe(): Promise<unknown> {
  const res = await api.get('/identity/me')
  return res.data
}

export async function getHrmMe(): Promise<unknown> {
  const res = await api.get('/hrm/me')
  return res.data
}

export type MyAccount = {
  id: number
  nhanVienId: number
  emailId: string | null
  sdtId: string | null
  diaChiId: string | null
  tenDangNhap: string
  quyen: number
}

export async function getMyAccount(): Promise<MyAccount> {
  const res = await api.get<MyAccount>('/identity/me/account')
  return res.data
}

export async function changeMyPassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.put('/identity/me/password', { currentPassword, newPassword })
}

