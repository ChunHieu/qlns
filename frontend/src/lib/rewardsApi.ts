import { api } from './api'

export type Reward = {
  id: number
  maKhenThuong: string
  lyDoKhenThuong: string
  soTienKhenThuong: number
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertReward = {
  lyDoKhenThuong: string
  soTienKhenThuong: number
}

export async function listRewards(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Reward>> {
  const res = await api.get<Page<Reward>>('/hrm/rewards', { params })
  return res.data
}

export async function getNextRewardCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/rewards/next-code')
  return res.data.code
}

export async function createReward(payload: UpsertReward): Promise<Reward> {
  const res = await api.post<Reward>('/hrm/rewards', payload)
  return res.data
}

export async function updateReward(id: number, payload: UpsertReward): Promise<Reward> {
  const res = await api.put<Reward>(`/hrm/rewards/${id}`, payload)
  return res.data
}

export async function deleteReward(id: number): Promise<void> {
  await api.delete(`/hrm/rewards/${id}`)
}

