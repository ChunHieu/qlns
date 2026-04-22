import { Navigate, useLocation } from 'react-router-dom'
import type { AppRole } from '../lib/token'
import { getAccessToken, getRole } from '../lib/token'

export function RequireRole({ allow, children }: { allow: AppRole[]; children: React.ReactNode }) {
  const token = getAccessToken()
  const role = getRole()
  const location = useLocation()

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!role || !allow.includes(role)) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

