import { api } from './api'

export type Religion = {
  id: number
  maTonGiao: string
  tenTonGiao: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertReligion = { tenTonGiao: string }

export async function listReligions(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Religion>> {
  const res = await api.get<Page<Religion>>('/hrm/religions', { params })
  return res.data
}

export async function createReligion(payload: UpsertReligion): Promise<Religion> {
  const res = await api.post<Religion>('/hrm/religions', payload)
  return res.data
}

export async function updateReligion(id: number, payload: UpsertReligion): Promise<Religion> {
  const res = await api.put<Religion>(`/hrm/religions/${id}`, payload)
  return res.data
}

export async function deleteReligion(id: number): Promise<void> {
  await api.delete(`/hrm/religions/${id}`)
}
