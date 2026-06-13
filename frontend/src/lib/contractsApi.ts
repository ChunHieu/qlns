import { api } from './api'

export type Contract = {
  id: number
  maHopDong: string
  nhanVienId: number
  ngayVaoLam: string
  ngayKetThuc: string
  moTa: string | null
  ngayKy: string
  phongBanId: number
  chucVuId: number
  diaDiemLamViec: string | null
  trangThai: string
  ngayGui: string | null
  signedFileUrl: string | null
  nguoiKyAdmin?: string | null
  ngayKyAdmin?: string | null
  chuKyAdminUrl?: string | null
  nguoiKyNhanVien?: string | null
  ngayKyNhanVien?: string | null
  chuKyNhanVienUrl?: string | null
  createdByUserId?: number | null
  createdAt?: string | null
  updatedByUserId?: number | null
  updatedAt?: string | null
}

export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type UpsertContract = {
  nhanVienId: number
  ngayVaoLam: string
  ngayKetThuc: string
  moTa: string | null
  ngayKy: string
  phongBanId: number
  chucVuId: number
  diaDiemLamViec: string | null
  trangThai: string
  ngayGui: string | null
  signedFileUrl: string | null
  nguoiKyAdmin?: string | null
  ngayKyAdmin?: string | null
  chuKyAdminUrl?: string | null
  nguoiKyNhanVien?: string | null
  ngayKyNhanVien?: string | null
  chuKyNhanVienUrl?: string | null
}

export type EmployeeSignContractPayload = {
  chuKyNhanVienUrl: string
  ngayKyNhanVien?: string | null
}

export type ContractWorkflowAlertItem = {
  contractId: number
  contractCode: string
  employeeId: number
  employeeCode?: string | null
  employeeName: string
  status: string
  ngayKy?: string | null
  ngayVaoLam?: string | null
  ngayKetThuc?: string | null
  ngayGui?: string | null
  phongBanId?: number | null
  chucVuId?: number | null
}

export type EmployeeWorkflowAlertItem = {
  employeeId: number
  employeeCode?: string | null
  employeeName: string
  employeeStatus?: string | null
}

export type ContractWorkflowOverview = {
  expiringWithinDays: number
  totalContracts: number
  waitingEmployeeSignCount: number
  expiringSoonCount: number
  employeesWithoutContractCount: number
  completedMissingWorkHistoryCount: number
  waitingEmployeeSignContracts: ContractWorkflowAlertItem[]
  expiringSoonContracts: ContractWorkflowAlertItem[]
  employeesWithoutContracts: EmployeeWorkflowAlertItem[]
  completedMissingWorkHistoryContracts: ContractWorkflowAlertItem[]
}

export type ContractSuggestion = {
  employeeId: number
  employeeCode?: string | null
  employeeName: string
  recommendedAction: 'FIRST_CONTRACT' | 'REPLACEMENT' | string
  hasPreviousContract: boolean
  latestContract?: ContractWorkflowAlertItem | null
  suggestedNgayKy: string
  suggestedNgayVaoLam: string
  suggestedNgayKetThuc: string
  suggestedTermMonths: number
  suggestedPhongBanId?: number | null
  suggestedChucVuId?: number | null
  suggestedDiaDiemLamViec?: string | null
  suggestedMoTa?: string | null
  hints: string[]
}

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

export async function getLatestContractForEmployee(employeeId: number): Promise<Contract | null> {
  const res = await listContracts({ employeeId, page: 0, size: 100 })
  if (!res.content.length) return null
  return [...res.content].sort((a, b) => {
    const aTime = new Date(a.ngayVaoLam).getTime()
    const bTime = new Date(b.ngayVaoLam).getTime()
    return bTime - aTime
  })[0] ?? null
}

export async function getContractWorkflowOverview(params?: { days?: number; limit?: number }): Promise<ContractWorkflowOverview> {
  const res = await api.get<ContractWorkflowOverview>('/hrm/contracts/workflow-overview', { params })
  return res.data
}

export async function getContractSuggestion(employeeId: number): Promise<ContractSuggestion> {
  const res = await api.get<ContractSuggestion>('/hrm/contracts/suggestions', { params: { employeeId } })
  return res.data
}

export async function getContract(id: number): Promise<Contract> {
  const res = await api.get<Contract>(`/hrm/contracts/${id}`)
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

export async function employeeSignContract(id: number, payload: EmployeeSignContractPayload): Promise<Contract> {
  const res = await api.post<Contract>(`/hrm/contracts/${id}/employee-sign`, payload)
  return res.data
}

export async function resendContractToEmployee(id: number): Promise<Contract> {
  const res = await api.post<Contract>(`/hrm/contracts/${id}/resend-to-employee`)
  return res.data
}

