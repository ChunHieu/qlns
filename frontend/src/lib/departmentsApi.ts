import { api } from './api'

export type Department = {
  id: number
  maPhongBan: string
  tenPhongBan: string
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertDepartment = {
  tenPhongBan: string
}

export async function listDepartments(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Department>> {
  const res = await api.get<Page<Department>>('/hrm/departments', { params })
  return res.data
}

export async function getNextDepartmentCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/departments/next-code')
  return res.data.code
}

export async function createDepartment(payload: UpsertDepartment): Promise<Department> {
  const res = await api.post<Department>('/hrm/departments', payload)
  return res.data
}

export async function updateDepartment(id: number, payload: UpsertDepartment): Promise<Department> {
  const res = await api.put<Department>(`/hrm/departments/${id}`, payload)
  return res.data
}

export async function deleteDepartment(id: number): Promise<void> {
  await api.delete(`/hrm/departments/${id}`)
}

