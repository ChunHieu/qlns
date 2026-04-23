import { api } from './api'

export type Payroll = {
  id: number
  nhanVienId: number
  chucVuId: number
  thoiGianLamViecId: number
  luongCoBanId: number
  phuCapId: number
  khenThuongId: number
  khoanTruId: number
  tongThuNhap: number
  ngayThanhToan: string
  phuongThucThanhToan: string
  tenKhoanTruId: string
  lyDoKhenThuongId: string
  tenPhuCapId: string
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertPayroll = Pick<
  Payroll,
  | 'nhanVienId'
  | 'chucVuId'
  | 'thoiGianLamViecId'
  | 'luongCoBanId'
  | 'phuCapId'
  | 'khenThuongId'
  | 'khoanTruId'
  | 'ngayThanhToan'
  | 'phuongThucThanhToan'
>

export async function listPayroll(params: {
  keyword?: string
  employeeId?: number
  page?: number
  size?: number
}): Promise<Page<Payroll>> {
  const res = await api.get<Page<Payroll>>('/hrm/payroll', { params })
  return res.data
}

export async function createPayroll(payload: UpsertPayroll): Promise<Payroll> {
  const res = await api.post<Payroll>('/hrm/payroll', payload)
  return res.data
}

export async function updatePayroll(id: number, payload: UpsertPayroll): Promise<Payroll> {
  const res = await api.put<Payroll>(`/hrm/payroll/${id}`, payload)
  return res.data
}

export async function deletePayroll(id: number): Promise<void> {
  await api.delete(`/hrm/payroll/${id}`)
}

