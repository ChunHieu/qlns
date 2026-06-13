import { api } from './api'
import type { Employee } from './employeesApi'
import type { BusinessTrip } from './businessTripsApi'
import type { LeaveRequest, LeaveRequestStatus } from './leaveRequestsApi'
import type { Payroll } from './payrollApi'
import type { Contract } from './contractsApi'

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export async function getMyEmployee(): Promise<Employee> {
  const res = await api.get<Employee>('/hrm/self/employee')
  return res.data
}

export async function listMyPayroll(params: { keyword?: string; page?: number; size?: number }): Promise<Page<Payroll>> {
  const res = await api.get<Page<Payroll>>('/hrm/self/payroll', { params })
  return res.data
}

export async function listMyBusinessTrips(params: {
  keyword?: string
  status?: boolean
  page?: number
  size?: number
}): Promise<Page<BusinessTrip>> {
  const res = await api.get<Page<BusinessTrip>>('/hrm/self/business-trips', { params })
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

export async function listMyContracts(params: {
  keyword?: string
  status?: string
  page?: number
  size?: number
}): Promise<Page<Contract>> {
  const res = await api.get<Page<Contract>>('/hrm/contracts', { params })
  return res.data
}
