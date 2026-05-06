import { api } from './api'

export type Ethnicity = {
  id: number
  maDanToc: string
  tenDanToc: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertEthnicity = { tenDanToc: string }

export async function listEthnicities(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Ethnicity>> {
  const res = await api.get<Page<Ethnicity>>('/hrm/ethnicities', { params })
  return res.data
}

export async function createEthnicity(payload: UpsertEthnicity): Promise<Ethnicity> {
  const res = await api.post<Ethnicity>('/hrm/ethnicities', payload)
  return res.data
}

export async function updateEthnicity(id: number, payload: UpsertEthnicity): Promise<Ethnicity> {
  const res = await api.put<Ethnicity>(`/hrm/ethnicities/${id}`, payload)
  return res.data
}

export async function deleteEthnicity(id: number): Promise<void> {
  await api.delete(`/hrm/ethnicities/${id}`)
}
