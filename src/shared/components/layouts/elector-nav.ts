import { ROUTES } from '@/shared/config/constants'
import type { NavItem } from './nav.types'

export const ELECTOR_NAV: NavItem[] = [
  { label: 'Inicio', to: ROUTES.protected.elector.index, exact: true },
  { label: 'Historial de votaciones', to: ROUTES.protected.elector.history },
  { label: 'Guía de usuario', to: ROUTES.protected.elector.guide },
  // Gating diferido: visible por ahora. Cuando las Tareas 17-22 expongan el
  // estado del proceso, condicionar a `state === 'PUBLISHED'` vía `available`.
  {
    label: 'Resultados',
    to: ROUTES.protected.elector.results,
    available: true,
  },
]
