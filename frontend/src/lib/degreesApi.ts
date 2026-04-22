import { api } from './api'

export type Degree = {
  id: number
  maBangCap: string
  tenBangCap: string
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertDegree = {
  tenBangCap: string
}

export async function listDegrees(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Degree>> {
  const res = await api.get<Page<Degree>>('/hrm/degrees', { params })
  return res.data
}

export async function getNextDegreeCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/degrees/next-code')
  return res.data.code
}

export async function createDegree(payload: UpsertDegree): Promise<Degree> {
  const res = await api.post<Degree>('/hrm/degrees', payload)
  return res.data
}

export async function updateDegree(id: number, payload: UpsertDegree): Promise<Degree> {
  const res = await api.put<Degree>(`/hrm/degrees/${id}`, payload)
  return res.data
}

export async function deleteDegree(id: number): Promise<void> {
  await api.delete(`/hrm/degrees/${id}`)
}

