import { api } from './api'

export type Employee = {
  id: number
  maNv: string
  tenNv: string
  hinhAnh: string | null
  ngaySinh: string
  noiSinh: string
  gioiTinh: string
  danTocId: number
  email: string
  sdt: string
  cccd: string
  ngayCap: string
  noiCap: string
  diaChi: string
  trinhDoId: number
  phongBanId: number
  chucVuId: number
  bangCapId: number
  chuyenMonId: number
  quocTichId: number
  tonGiaoId: number
}

export type NextCodeResponse = { code: string }

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertEmployee = Omit<Employee, 'id'> & { hinhAnh?: string | null }

export type EmployeeDegree = {
  id: number
  nhanVienId: number
  bangCapId: number
  chuyenNganh?: string | null
  noiDaoTao?: string | null
  namTotNghiep?: number | null
  xepLoai?: string | null
  laBangCapChinh?: boolean | null
}

export type UpsertEmployeeDegree = {
  bangCapId: number
  chuyenNganh?: string | null
  noiDaoTao?: string | null
  namTotNghiep?: number | null
  xepLoai?: string | null
  laBangCapChinh?: boolean | null
}

export async function listEmployees(params: {
  keyword?: string
  phongBanId?: number
  chucVuId?: number
  gioiTinh?: string
  page?: number
  size?: number
}): Promise<Page<Employee>> {
  const res = await api.get<Page<Employee>>('/hrm/employees', { params })
  return res.data
}

export async function getEmployee(id: number): Promise<Employee> {
  const res = await api.get<Employee>(`/hrm/employees/${id}`)
  return res.data
}

export async function getNextEmployeeCode(): Promise<string> {
  const res = await api.get<NextCodeResponse>('/hrm/employees/next-code')
  return res.data.code
}

export async function createEmployee(payload: UpsertEmployee): Promise<Employee> {
  const res = await api.post<Employee>('/hrm/employees', payload)
  return res.data
}

export async function updateEmployee(id: number, payload: UpsertEmployee): Promise<Employee> {
  const res = await api.put<Employee>(`/hrm/employees/${id}`, payload)
  return res.data
}

export async function deleteEmployee(id: number): Promise<void> {
  await api.delete(`/hrm/employees/${id}`)
}

export async function listEmployeeDegrees(employeeId: number): Promise<EmployeeDegree[]> {
  const res = await api.get<EmployeeDegree[]>(`/hrm/employees/${employeeId}/degrees`)
  return res.data
}

export async function createEmployeeDegree(employeeId: number, payload: UpsertEmployeeDegree): Promise<EmployeeDegree> {
  const res = await api.post<EmployeeDegree>(`/hrm/employees/${employeeId}/degrees`, payload)
  return res.data
}

export async function updateEmployeeDegree(employeeId: number, rowId: number, payload: UpsertEmployeeDegree): Promise<EmployeeDegree> {
  const res = await api.put<EmployeeDegree>(`/hrm/employees/${employeeId}/degrees/${rowId}`, payload)
  return res.data
}

export async function deleteEmployeeDegree(employeeId: number, rowId: number): Promise<void> {
  await api.delete(`/hrm/employees/${employeeId}/degrees/${rowId}`)
}

