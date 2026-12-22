import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getAuthToken } from '@/services/api'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  if (!getAuthToken()) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
