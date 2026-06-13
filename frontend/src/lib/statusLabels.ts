export function getContractStatusLabel(status?: string | null): string {
  switch ((status ?? '').trim().toUpperCase()) {
    case 'DRAFT':
      return 'Nháp'
    case 'COMPANY_SIGNED':
      return 'Công ty đã ký'
    case 'SENT_TO_EMPLOYEE':
      return 'Đã gửi nhân viên ký'
    case 'COMPLETED':
      return 'Đã hoàn thành'
    case 'SIGNED':
      return 'Đã hoàn thành'
    case 'EXPIRED':
      return 'Hết hạn'
    case 'TERMINATED':
      return 'Đã chấm dứt'
    default:
      return status?.trim() || 'Chưa rõ'
  }
}

export function getEmployeeStatusLabel(status?: string | null): string {
  switch ((status ?? '').trim().toUpperCase()) {
    case 'PENDING_CONTRACT':
      return 'Chờ tạo hợp đồng'
    case 'CONTRACT_SENT':
      return 'Đã gửi hợp đồng'
    case 'ACTIVE':
      return 'Đang làm việc'
    case 'INACTIVE':
      return 'Ngừng hoạt động'
    default:
      return status?.trim() || 'Chưa rõ'
  }
}
