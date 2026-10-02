import type { BadgeVariant } from '@/shared/components/ui'
import type { UpcomingDays } from './types'

export const DEFAULT_UPCOMING_DAYS: UpcomingDays = 30

export const UPCOMING_DAYS_OPTIONS: readonly UpcomingDays[] = [30, 60, 90]

export const RECENT_ACTIVITY_LIMIT = 5

export type ElectionStatusMeta = {
  variant: BadgeVariant
  label: string
}

/**
 * Vocabulario de estados de elección replicado de `CandidateElections` /
 * `ElectorElections`, indexado por las claves en minúsculas que devuelve
 * `GET /api/v1/dashboard/elections/status`.
 */
export const ELECTION_STATUS_META: Record<string, ElectionStatusMeta> = {
  created: { variant: 'info', label: 'Borrador' },
  published: { variant: 'success', label: 'Publicada' },
  active: { variant: 'accent', label: 'Activa' },
  closed: { variant: 'neutral', label: 'Finalizada' },
  pending: { variant: 'warning', label: 'Pendiente' },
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
