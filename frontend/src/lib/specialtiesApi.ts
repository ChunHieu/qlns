import { api } from './api'

export type Specialty = {
  id: number
  maChuyenMon: string
  tenChuyenMon: string
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertSpecialty = {
  tenChuyenMon: string
}

export async function listSpecialties(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Specialty>> {
  const res = await api.get<Page<Specialty>>('/hrm/specializations', { params })
  return res.data
}

export async function getNextSpecialtyCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/specializations/next-code')
  return res.data.code
}

export async function createSpecialty(payload: UpsertSpecialty): Promise<Specialty> {
  const res = await api.post<Specialty>('/hrm/specializations', payload)
  return res.data
}

export async function updateSpecialty(id: number, payload: UpsertSpecialty): Promise<Specialty> {
  const res = await api.put<Specialty>(`/hrm/specializations/${id}`, payload)
  return res.data
}

export async function deleteSpecialty(id: number): Promise<void> {
  await api.delete(`/hrm/specializations/${id}`)
}

