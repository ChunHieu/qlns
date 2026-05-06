import { api } from './api'

export type Allowance = {
  id: number
  tenPhuCap: string
  soTienPhuCap: number
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertAllowance = { tenPhuCap: string; soTienPhuCap: number }

export async function listAllowances(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Allowance>> {
  const res = await api.get<Page<Allowance>>('/hrm/allowances', { params })
  return res.data
}

export async function createAllowance(payload: UpsertAllowance): Promise<Allowance> {
  const res = await api.post<Allowance>('/hrm/allowances', payload)
  return res.data
}

export async function updateAllowance(id: number, payload: UpsertAllowance): Promise<Allowance> {
  const res = await api.put<Allowance>(`/hrm/allowances/${id}`, payload)
  return res.data
}

export async function deleteAllowance(id: number): Promise<void> {
  await api.delete(`/hrm/allowances/${id}`)
}
