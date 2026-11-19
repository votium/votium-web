import { ROUTES } from '@/shared/config/constants'
import type { NavItem } from './nav.types'

export const ELECTOR_NAV: NavItem[] = [
  { label: 'Inicio', to: ROUTES.protected.elector.index, exact: true },
  { label: 'Elecciones', to: ROUTES.protected.elector.history },
  { label: 'Certificados', to: ROUTES.protected.elector.certificates },
  { label: 'Guía de usuario', to: ROUTES.protected.elector.guide },
]
