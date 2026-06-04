import { api } from './api'

export type LeaveRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
export type LeaveRequestType = 'NGHI_PHEP' | 'TANG_CA'

export type LeaveRequest = {
  id: number
  maDon: string
  nhanVienId: number
  loaiDon: LeaveRequestType
  tuNgay: string
  denNgay: string
  soNgay: number
  lyDo: string
  trangThai: LeaveRequestStatus
  nguoiDuyetId: number | null
  ghiChuDuyet: string | null
  createdAt: string
  updatedAt: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type CreateLeaveRequest = {
  loaiDon: LeaveRequestType
  tuNgay: string
  denNgay: string
  lyDo: string
}

export type ReviewLeaveRequest = {
  ghiChuDuyet?: string
}

export async function listLeaveRequests(params: {
  keyword?: string
  employeeId?: number
  status?: LeaveRequestStatus
  requestType?: LeaveRequestType
  page?: number
  size?: number
}): Promise<Page<LeaveRequest>> {
  const res = await api.get<Page<LeaveRequest>>('/hrm/leave-requests', { params })
  return res.data
}

export async function approveLeaveRequest(id: number, payload: ReviewLeaveRequest): Promise<LeaveRequest> {
  const res = await api.put<LeaveRequest>(`/hrm/leave-requests/${id}/approve`, payload)
  return res.data
}

export async function rejectLeaveRequest(id: number, payload: ReviewLeaveRequest): Promise<LeaveRequest> {
  const res = await api.put<LeaveRequest>(`/hrm/leave-requests/${id}/reject`, payload)
  return res.data
}

export async function listMyLeaveRequests(params: {
  keyword?: string
  status?: LeaveRequestStatus
  page?: number
  size?: number
}): Promise<Page<LeaveRequest>> {
  const res = await api.get<Page<LeaveRequest>>('/hrm/self/leave-requests', { params })
  return res.data
}

export async function createMyLeaveRequest(payload: CreateLeaveRequest): Promise<LeaveRequest> {
  const res = await api.post<LeaveRequest>('/hrm/self/leave-requests', payload)
  return res.data
}

export async function cancelMyLeaveRequest(id: number): Promise<LeaveRequest> {
  const res = await api.put<LeaveRequest>(`/hrm/self/leave-requests/${id}/cancel`)
  return res.data
}
