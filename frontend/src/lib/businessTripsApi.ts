import { api } from './api'

export type BusinessTrip = {
  id: number
  maCongTac: string
  nhanVienId: number
  ngayBatDau: string
  ngayKetThuc: string
  diaDiem: string
  mucDich: string
  trangThai: boolean
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertBusinessTrip = Omit<BusinessTrip, 'id' | 'maCongTac'>

export async function listBusinessTrips(params: {
  keyword?: string
  employeeId?: number
  status?: boolean
  page?: number
  size?: number
}): Promise<Page<BusinessTrip>> {
  const res = await api.get<Page<BusinessTrip>>('/hrm/business-trips', { params })
  return res.data
}

export async function createBusinessTrip(payload: UpsertBusinessTrip): Promise<BusinessTrip> {
  const res = await api.post<BusinessTrip>('/hrm/business-trips', payload)
  return res.data
}

export async function updateBusinessTrip(id: number, payload: UpsertBusinessTrip): Promise<BusinessTrip> {
  const res = await api.put<BusinessTrip>(`/hrm/business-trips/${id}`, payload)
  return res.data
}

export async function updateBusinessTripStatus(id: number, trangThai: boolean): Promise<BusinessTrip> {
  const res = await api.patch<BusinessTrip>(`/hrm/business-trips/${id}/status`, { trangThai })
  return res.data
}

export async function deleteBusinessTrip(id: number): Promise<void> {
  await api.delete(`/hrm/business-trips/${id}`)
}

