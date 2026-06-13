import { api } from './api'

export type Payroll = {
  id: number
  nhanVienId: number
  chucVuId: number
  thoiGianLamViecId: number
  phuCapId: number
  khenThuongId: number
  khoanTruId: number
  tongThuNhap: number
  ngayThanhToan: string
  phuongThucThanhToan: string
  tenKhoanTruId: string
  lyDoKhenThuongId: string
  tenPhuCapId: string
  items: PayrollItem[]
  tenChucVu?: string
  luongCoBan?: number
  luongTheoNgay?: number
  soNgayCongGoc?: number
  tongNgayNghiDaDuyet?: number
  tongNgayTangCaDaDuyet?: number
  soNgayCongTinhLuong?: number
  thangNam?: string
  luongCongThuong?: number
  luongTangCa?: number
  tongPhuCap?: number
  tongKhenThuong?: number
  tongKhoanTru?: number
}

export type PayrollItemType = 'PHU_CAP' | 'KHEN_THUONG' | 'KHOAN_TRU'

export type PayrollItem = {
  id?: number
  loai: PayrollItemType
  refId: number
  tenMuc: string
  soTien: number
}

export type UpsertPayrollItem = {
  loai: PayrollItemType
  refId: number
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type EffectivePosition = {
  chucVuId: number
  tenChucVu: string
}

export type UpsertPayroll = Pick<
  Payroll,
  | 'nhanVienId'
  | 'thoiGianLamViecId'
  | 'ngayThanhToan'
  | 'phuongThucThanhToan'
> & {
  chucVuId?: number
  items: UpsertPayrollItem[]
}

export async function listPayroll(params: {
  keyword?: string
  employeeId?: number
  paymentMethod?: string
  paidFrom?: string
  paidTo?: string
  page?: number
  size?: number
}): Promise<Page<Payroll>> {
  const res = await api.get<Page<Payroll>>('/hrm/payroll', { params })
  return res.data
}

export async function recalculatePayroll(params: { employeeId?: number } = {}): Promise<void> {
  await api.post('/hrm/payroll/recalculate', null, { params })
}

export async function createPayroll(payload: UpsertPayroll): Promise<Payroll> {
  const { chucVuId, ...body } = payload
  const res = await api.post<Payroll>('/hrm/payroll', body)
  return res.data
}

export async function updatePayroll(id: number, payload: UpsertPayroll): Promise<Payroll> {
  const { chucVuId, ...body } = payload
  const res = await api.put<Payroll>(`/hrm/payroll/${id}`, body)
  return res.data
}

export async function getPayrollDetail(id: number): Promise<Payroll> {
  const res = await api.get<Payroll>(`/hrm/payroll/${id}`)
  return res.data
}

export async function deletePayroll(id: number): Promise<void> {
  await api.delete(`/hrm/payroll/${id}`)
}

export async function getEffectivePosition(params: {
  nhanVienId: number
  thoiGianLamViecId: number
}): Promise<EffectivePosition> {
  const res = await api.get<EffectivePosition>('/hrm/payroll/effective-position', { params })
  return res.data
}

