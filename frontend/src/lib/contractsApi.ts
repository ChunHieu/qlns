import { api } from './api'

export type Contract = {
  id: number
  maHopDong: string
  nhanVienId: number
  ngayVaoLam: string
  ngayKetThuc: string
  moTa: string | null
  ngayKy: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertContract = Omit<Contract, 'id' | 'maHopDong'>

export async function listContracts(params: {
  keyword?: string
  employeeId?: number
  status?: string
  page?: number
  size?: number
}): Promise<Page<Contract>> {
  const res = await api.get<Page<Contract>>('/hrm/contracts', { params })
  return res.data
}

export async function createContract(payload: UpsertContract): Promise<Contract> {
  const res = await api.post<Contract>('/hrm/contracts', payload)
  return res.data
}

export async function updateContract(id: number, payload: UpsertContract): Promise<Contract> {
  const res = await api.put<Contract>(`/hrm/contracts/${id}`, payload)
  return res.data
}

export async function deleteContract(id: number): Promise<void> {
  await api.delete(`/hrm/contracts/${id}`)
}

