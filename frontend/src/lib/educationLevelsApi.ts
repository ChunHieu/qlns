import { api } from './api'

export type EducationLevel = {
  id: number
  maTrinhDo: string
  tenTrinhDo: string
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertEducationLevel = {
  tenTrinhDo: string
}

export async function listEducationLevels(params: { keyword?: string; page?: number; size?: number }): Promise<Page<EducationLevel>> {
  const res = await api.get<Page<EducationLevel>>('/hrm/education-levels', { params })
  return res.data
}

export async function getNextEducationLevelCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/education-levels/next-code')
  return res.data.code
}

export async function createEducationLevel(payload: UpsertEducationLevel): Promise<EducationLevel> {
  const res = await api.post<EducationLevel>('/hrm/education-levels', payload)
  return res.data
}

export async function updateEducationLevel(id: number, payload: UpsertEducationLevel): Promise<EducationLevel> {
  const res = await api.put<EducationLevel>(`/hrm/education-levels/${id}`, payload)
  return res.data
}

export async function deleteEducationLevel(id: number): Promise<void> {
  await api.delete(`/hrm/education-levels/${id}`)
}

