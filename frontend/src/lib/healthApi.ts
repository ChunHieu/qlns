import { api } from './api'

export type ServiceHealth = {
  key: 'gateway' | 'identity' | 'hrm'
  label: string
  status: 'UP' | 'DOWN'
  detail?: string
}

type ActuatorHealthResponse = {
  status?: string
  components?: Record<string, { status?: string }>
}

async function checkOne(path: string): Promise<{ status: 'UP' | 'DOWN'; detail?: string }> {
  try {
    const res = await api.get<ActuatorHealthResponse>(path, { timeout: 5000 })
    const status = String(res.data?.status ?? '').toUpperCase()
    return { status: status === 'UP' ? 'UP' : 'DOWN', detail: status || undefined }
  } catch (e: any) {
    const code = e?.response?.status
    return { status: 'DOWN', detail: code ? `HTTP ${code}` : (e?.code || e?.message || 'lỗi kết nối') }
  }
}

export async function getServicesHealth(): Promise<ServiceHealth[]> {
  const [gateway, identity, hrm] = await Promise.all([
    checkOne('/actuator/health'),
    checkOne('/identity/actuator/health'),
    checkOne('/hrm/actuator/health'),
  ])
  return [
    { key: 'gateway', label: 'API Gateway', ...gateway },
    { key: 'identity', label: 'Dịch vụ Identity', ...identity },
    { key: 'hrm', label: 'Dịch vụ HRM', ...hrm },
  ]
}
