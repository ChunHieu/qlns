import { api } from './api'

export type ReportsSummary = {
  nhanVien: number
  phongBan: number
  chucVu: number
  hopDong: number
  congTac: number
  luong: number
  khenThuong: number
  phucap: number
  khoantru: number
}

export type ReportsOverview = {
  summary: ReportsSummary
  hopDongDangHieuLuc: number
  hopDongHetHan: number
  hopDongSapHetHan30Ngay: number
  quyLuongThangNay: number
  banGhiLuongThangNay: number
}

export async function getReportsSummary(): Promise<ReportsSummary> {
  const res = await api.get<ReportsSummary>('/hrm/reports/summary')
  return res.data
}

export async function getReportsOverview(): Promise<ReportsOverview> {
  const res = await api.get<ReportsOverview>('/hrm/reports/overview')
  return res.data
}
