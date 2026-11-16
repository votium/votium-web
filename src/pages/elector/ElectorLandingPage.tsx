import { ElectorLandingView } from '@/modules/elections'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorLandingPage() {
  usePage('Inicio')

  return <ElectorLandingView />
}
