import { api } from './api'

export type Position = {
  id: number
  maChucVu: string
  tenChucVu: string
  luongCoBan: number
  moTa: string | null
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertPosition = {
  tenChucVu: string
  luongCoBan: number
  moTa?: string | null
}

export async function listPositions(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Position>> {
  const res = await api.get<Page<Position>>('/hrm/positions', { params })
  return res.data
}

export async function getNextPositionCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/positions/next-code')
  return res.data.code
}

export async function createPosition(payload: UpsertPosition): Promise<Position> {
  const res = await api.post<Position>('/hrm/positions', payload)
  return res.data
}

export async function updatePosition(id: number, payload: UpsertPosition): Promise<Position> {
  const res = await api.put<Position>(`/hrm/positions/${id}`, payload)
  return res.data
}

export async function deletePosition(id: number): Promise<void> {
  await api.delete(`/hrm/positions/${id}`)
}

