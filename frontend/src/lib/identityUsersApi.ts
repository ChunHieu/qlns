import { api } from './api'

export type IdentityUser = {
  id: number
  nhanVienId: number
  emailId: string | null
  sdtId: string | null
  diaChiId: string | null
  tenDangNhap: string
  quyen: number
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type CreateIdentityUser = {
  nhanVienId: number
  emailId?: string | null
  sdtId?: string | null
  diaChiId?: string | null
  tenDangNhap: string
  password: string
  quyen: number
}

export type UpdateIdentityUser = {
  nhanVienId: number
  emailId?: string | null
  sdtId?: string | null
  diaChiId?: string | null
  tenDangNhap: string
  newPassword?: string | null
  quyen: number
}

export async function listIdentityUsers(params: { keyword?: string; page?: number; size?: number }): Promise<Page<IdentityUser>> {
  const res = await api.get<Page<IdentityUser>>('/identity/users', { params })
  return res.data
}

export async function createIdentityUser(payload: CreateIdentityUser): Promise<IdentityUser> {
  const res = await api.post<IdentityUser>('/identity/users', payload)
  return res.data
}

export async function updateIdentityUser(id: number, payload: UpdateIdentityUser): Promise<IdentityUser> {
  const res = await api.put<IdentityUser>(`/identity/users/${id}`, payload)
  return res.data
}

export async function deleteIdentityUser(id: number): Promise<void> {
  await api.delete(`/identity/users/${id}`)
}

