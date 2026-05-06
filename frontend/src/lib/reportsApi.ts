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

export async function getReportsSummary(): Promise<ReportsSummary> {
  const res = await api.get<ReportsSummary>('/hrm/reports/summary')
  return res.data
}
