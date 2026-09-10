import { Navigate } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'

export function RootRedirect() {
  return <Navigate to={ROUTES.public.electorLogin} replace />
}
