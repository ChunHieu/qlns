import { api } from './api'

export type Nationality = {
  id: number
  maQuocTich: string
  tenQuocTich: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertNationality = { tenQuocTich: string }

export async function listNationalities(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Nationality>> {
  const res = await api.get<Page<Nationality>>('/hrm/nationalities', { params })
  return res.data
}

export async function createNationality(payload: UpsertNationality): Promise<Nationality> {
  const res = await api.post<Nationality>('/hrm/nationalities', payload)
  return res.data
}

export async function updateNationality(id: number, payload: UpsertNationality): Promise<Nationality> {
  const res = await api.put<Nationality>(`/hrm/nationalities/${id}`, payload)
  return res.data
}

export async function deleteNationality(id: number): Promise<void> {
  await api.delete(`/hrm/nationalities/${id}`)
}
