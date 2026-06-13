import { api } from './api'

export type WorkHistory = {
  id: number
  nhanVienId: number
  hopDongId?: number | null
  tuNgay: string
  denNgay: string | null
  chucVuId: number
  phongBanId: number
  diaDiem: string
  moTa: string | null
}

export type UpsertWorkHistory = Omit<WorkHistory, 'id'> & {
  syncEmployeeCurrentPosition?: boolean
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
}

export async function listWorkHistory(params: {
  employeeId?: number
  keyword?: string
  page?: number
  size?: number
}): Promise<Page<WorkHistory>> {
  const res = await api.get<Page<WorkHistory>>('/hrm/work-history', { params })
  return res.data
}

export async function createWorkHistory(payload: UpsertWorkHistory): Promise<WorkHistory> {
  const res = await api.post<WorkHistory>('/hrm/work-history', payload)
  return res.data
}

export async function updateWorkHistory(id: number, payload: UpsertWorkHistory): Promise<WorkHistory> {
  const res = await api.put<WorkHistory>(`/hrm/work-history/${id}`, payload)
  return res.data
}

export async function deleteWorkHistory(id: number): Promise<void> {
  await api.delete(`/hrm/work-history/${id}`)
}
