import type { BadgeVariant } from '@/shared/components/ui'
import type { ElectionStatusKey, LifecycleMilestones } from './types'

/** Estados en los que R2 y R3 están disponibles (regla del backend). */
export const FINISHED_STATUSES: readonly ElectionStatusKey[] = [
  'CLOSED',
  'PUBLISHED',
]

export function isReportFinished(status: ElectionStatusKey): boolean {
  return FINISHED_STATUSES.includes(status)
}

export const REPORT_NOT_AVAILABLE_CODE = 'ELECTION_REPORT_NOT_AVAILABLE'

export type ReportTabId = 'participation' | 'programs' | 'lifecycle'

export const REPORT_TABS: { id: ReportTabId; label: string }[] = [
  { id: 'participation', label: 'Participación' },
  { id: 'programs', label: 'Por programa' },
  { id: 'lifecycle', label: 'Trazabilidad' },
]

export const REPORT_TEXTS = {
  notAvailableTitle: 'Reporte no disponible',
  notAvailableMessage:
    'Este reporte estará disponible cuando la elección finalice.',
  noEnabledElectors: 'La elección no tiene electores habilitados',
  noPrograms: 'No hay programas en el censo de la elección',
  systemActor: 'Sistema (automático)',
  emptyMilestone: '—',
  noTransitions: 'Sin cambios de estado registrados',
} as const

export interface StatusBadgeMeta {
  variant: BadgeVariant
  label: string
  dot?: boolean
}

/**
 * Badge por estado. Se declara aquí porque los módulos son autónomos: no se
 * importa desde `modules/elections`.
 */
export const REPORT_STATUS_BADGE_META: Record<
  ElectionStatusKey,
  StatusBadgeMeta
> = {
  PENDING: { variant: 'warning', label: 'Pendiente' },
  FINALIZING: { variant: 'info', label: 'Finalizando', dot: true },
  SYNC_ERROR: { variant: 'error', label: 'Error de sincronización' },
  CREATED: { variant: 'info', label: 'Creada' },
  ACTIVE: { variant: 'accent', label: 'Activa', dot: true },
  CLOSED: { variant: 'neutral', label: 'Cerrada' },
  PUBLISHED: { variant: 'success', label: 'Publicada' },
  CANCELLED: { variant: 'error', label: 'Cancelada' },
}

/** Clave cruda desconocida → `neutral` con la clave tal cual. */
export function reportStatusBadgeMeta(status: string): StatusBadgeMeta {
  return (
    REPORT_STATUS_BADGE_META[status as ElectionStatusKey] ?? {
      variant: 'neutral',
      label: status,
    }
  )
}

export const LIFECYCLE_MILESTONES: {
  key: keyof LifecycleMilestones
  label: string
}[] = [
  { key: 'createdAt', label: 'Creada' },
  { key: 'startedAt', label: 'Iniciada' },
  { key: 'closedAt', label: 'Cerrada' },
  { key: 'publishedAt', label: 'Publicada' },
  { key: 'canceledAt', label: 'Cancelada' },
]
