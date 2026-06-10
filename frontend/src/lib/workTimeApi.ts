import { api } from './api'

export type WorkTime = {
  id: number
  nhanVienId: number
  soNgayCongGoc: number
  tongNgayNghiDaDuyet: number
  tongNgayTangCaDaDuyet: number
  soNgayCongTinhLuong: number
  thangNam?: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertWorkTime = Pick<WorkTime, 'nhanVienId' | 'soNgayCongGoc' | 'thangNam'>

export async function listWorkTime(params: { employeeId?: number; thangNam?: string; page?: number; size?: number }): Promise<Page<WorkTime>> {
  const res = await api.get<Page<WorkTime>>('/hrm/work-time', { params })
  return res.data
}

export async function recalculateWorkTime(params: { employeeId?: number } = {}): Promise<void> {
  await api.post('/hrm/work-time/recalculate', null, { params })
}

export async function createWorkTime(payload: UpsertWorkTime): Promise<WorkTime> {
  const res = await api.post<WorkTime>('/hrm/work-time', payload)
  return res.data
}

export async function updateWorkTime(id: number, payload: UpsertWorkTime): Promise<WorkTime> {
  const res = await api.put<WorkTime>(`/hrm/work-time/${id}`, payload)
  return res.data
}

export async function deleteWorkTime(id: number): Promise<void> {
  await api.delete(`/hrm/work-time/${id}`)
}

