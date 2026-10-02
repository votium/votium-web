import type { BadgeVariant } from '@/shared/components/ui'
import type { LucideIcon } from 'lucide-react'
import { CircleCheck, FileText, Hourglass, Lock, Megaphone } from 'lucide-react'
import type { ElectionStatusKey, UpcomingDays } from './types'

export const DEFAULT_UPCOMING_DAYS: UpcomingDays = 30

export const UPCOMING_DAYS_OPTIONS: readonly UpcomingDays[] = [30, 60, 90]

export const RECENT_ACTIVITY_LIMIT = 5

export type ElectionStatusMeta = {
  variant: BadgeVariant
  label: string
  /** Superficie de la ficha: distingue cada estado sin depender solo del color. */
  surface: string
  /** Barra vertical e intensidad del color del estado. */
  bar: string
  labelTone: string
  icon: LucideIcon
  iconSurface: string
}

/** Orden oficial del ciclo de vida de una elección (`DESIGN_SYSTEM.md` §15.1). */
export const ELECTION_STATUS_ORDER: readonly ElectionStatusKey[] = [
  'PENDING',
  'CREATED',
  'ACTIVE',
  'CLOSED',
  'PUBLISHED',
]

/**
 * Vocabulario de estados de elección indexado por las claves que devuelve
 * `GET /api/v1/dashboard/elections/status`, ya normalizadas por
 * `dashboardMapper.toStatusCounts`.
 */
export const ELECTION_STATUS_META: Record<
  ElectionStatusKey,
  ElectionStatusMeta
> = {
  PENDING: {
    variant: 'warning',
    label: 'Pendiente',
    surface: 'border-warning-500/50 bg-warning-50',
    bar: 'bg-warning-500',
    labelTone: 'text-warning-700',
    icon: Hourglass,
    iconSurface: 'bg-warning-500/20 text-warning-700',
  },
  CREATED: {
    variant: 'info',
    label: 'Creada',
    surface: 'border-info-500/50 bg-info-50',
    bar: 'bg-info-500',
    labelTone: 'text-info-700',
    icon: FileText,
    iconSurface: 'bg-info-500/20 text-info-700',
  },
  ACTIVE: {
    variant: 'accent',
    label: 'Activa',
    surface: 'border-accent-500/50 bg-accent-50',
    bar: 'bg-accent-500',
    labelTone: 'text-accent-700',
    icon: CircleCheck,
    iconSurface: 'bg-accent-500/20 text-accent-700',
  },
  CLOSED: {
    variant: 'neutral',
    label: 'Cerrada',
    surface: 'border-neutral-400 bg-neutral-100',
    bar: 'bg-neutral-500',
    labelTone: 'text-neutral-800',
    icon: Lock,
    iconSurface: 'bg-neutral-300 text-neutral-800',
  },
  PUBLISHED: {
    variant: 'success',
    label: 'Publicada',
    surface: 'border-success-500/50 bg-success-50',
    bar: 'bg-success-600',
    labelTone: 'text-success-700',
    icon: Megaphone,
    iconSurface: 'bg-success-500/20 text-success-700',
  },
}

/**
 * Catálogo inicial de acciones de auditoría, derivado de las acciones ya
 * existentes en el portal. Todo código no listado se muestra tal cual.
 */
export const ACTIVITY_ACTION_LABELS: Record<string, string> = {
  LOGIN: 'Inició sesión',
  LOGOUT: 'Cerró sesión',
  MFA_VERIFIED: 'Verificó el código de acceso',
  ELECTION_CREATED: 'Creó una elección',
  ELECTION_UPDATED: 'Actualizó una elección',
  ELECTION_PUBLISHED: 'Publicó una elección',
  ELECTION_STARTED: 'Inició una elección',
  ELECTION_CLOSED: 'Cerró una elección',
  CANDIDATE_CREATED: 'Creó un candidato',
  CANDIDATE_UPDATED: 'Actualizó un candidato',
  CANDIDATE_ACTIVATED: 'Activó un candidato',
  CANDIDATE_DEACTIVATED: 'Desactivó un candidato',
  ELECTOR_CREATED: 'Creó un votante',
  ELECTOR_IMPORTED: 'Cargó votantes',
  ELECTOR_UPDATED: 'Actualizó un votante',
  ELECTOR_ACTIVATED: 'Activó un votante',
  ELECTOR_DEACTIVATED: 'Desactivó un votante',
  USER_CREATED: 'Creó un usuario',
  USER_ACTIVATED: 'Activó un usuario',
  USER_DISABLED: 'Desactivó un usuario',
  USER_DELETED: 'Eliminó un usuario',
}

export const ACTIVITY_RESOURCE_LABELS: Record<string, string> = {
  ELECTION: 'Elección',
  CANDIDATE: 'Candidato',
  ELECTOR: 'Votante',
  USER: 'Usuario',
  AUDITOR: 'Auditor',
  AUTH: 'Sesión',
}

export const SYSTEM_ACTOR_LABEL = 'Acción del sistema'
