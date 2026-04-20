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

export async function getIdentityMe(): Promise<unknown> {
  const res = await api.get('/identity/me')
  return res.data
}

export async function getHrmMe(): Promise<unknown> {
  const res = await api.get('/hrm/me')
  return res.data
}

