import { api } from './api'

export type Deduction = {
  id: number
  maKhoanTru: string
  tenKhoanTru: string
  soTien: number
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertDeduction = { tenKhoanTru: string; soTien: number }

export async function listDeductions(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Deduction>> {
  const res = await api.get<Page<Deduction>>('/hrm/deductions', { params })
  return res.data
}

export async function createDeduction(payload: UpsertDeduction): Promise<Deduction> {
  const res = await api.post<Deduction>('/hrm/deductions', payload)
  return res.data
}

export async function updateDeduction(id: number, payload: UpsertDeduction): Promise<Deduction> {
  const res = await api.put<Deduction>(`/hrm/deductions/${id}`, payload)
  return res.data
}

export async function deleteDeduction(id: number): Promise<void> {
  await api.delete(`/hrm/deductions/${id}`)
}
