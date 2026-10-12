import type { Path } from 'react-hook-form'
import { Megaphone, Play, Square, XCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { BadgeVariant } from '@/shared/components/ui'
import type { ElectionBasicInfoFormData } from './schemas'
import type { ElectionStatusKey, ElectionWizardStep } from './types'

/** Clave del borrador del wizard en `sessionStorage` (`shared/lib/sessionStorage.ts`). */
export const ELECTION_WIZARD_SESSION_KEY = 'votium.election.wizard'

/**
 * Rutas del formulario del Paso 1 en orden de tabulación, con el `id` del
 * elemento al que se enfoca cuando el submit es inválido. Para los grupos
 * fecha+hora, la ruta de fecha es la primaria del `DateTimeField`.
 */
export const BASIC_INFO_FIELDS: readonly {
  path: Path<ElectionBasicInfoFormData>
  id: string
}[] = [
  { path: 'name', id: 'name' },
  { path: 'description', id: 'description' },
  { path: 'startDate', id: 'startDate-date' },
  { path: 'startTime', id: 'startDate-time' },
  { path: 'endDate', id: 'endDate-date' },
  { path: 'endTime', id: 'endDate-time' },
]

/**
 * Rutas que aceptan errores devueltos por el backend. Incluye
 * `blankVoteEnabled`, que no tiene `id` propio porque la interfaz lo agrupa en
 * un `RadioGroup` sin validación local.
 */
export const BASIC_INFO_PATHS: readonly Path<ElectionBasicInfoFormData>[] = [
  ...BASIC_INFO_FIELDS.map((field) => field.path),
  'blankVoteEnabled',
]

export const ELECTION_WIZARD_STEPS: readonly ElectionWizardStep[] = [
  {
    id: 'basic-info',
    title: 'Información básica',
    description:
      'Define el nombre, la descripción y el período de votación de la elección.',
  },
  {
    id: 'candidacies',
    title: 'Candidaturas',
    description: 'Registra las candidaturas que aparecerán en la urna.',
  },
  {
    id: 'electoral-roll',
    title: 'Padrón de votantes',
    description: 'Define quiénes están habilitados para votar en la elección.',
  },
]

export const BASIC_INFO_STEP_INDEX = 0
export const CANDIDACIES_STEP_INDEX = 1
export const ELECTORAL_ROLL_STEP_INDEX = 2

/**
 * Vocabulario de estados del ciclo de vida de una elección
 * (`docs/DESIGN_SYSTEM.md` §15.1). Se declara aquí porque los módulos son
 * autónomos: no se importa desde `modules/dashboard`.
 */
export const ELECTION_STATUS_LABELS: Record<ElectionStatusKey, string> = {
  PENDING: 'Pendiente',
  CREATED: 'Creada',
  ACTIVE: 'Activa',
  CLOSED: 'Cerrada',
  PUBLISHED: 'Publicada',
  CANCELED: 'Cancelada',
}

/** Variante visual de cada estado (vocabulario heredado del dashboard). */
export interface ElectionStatusBadgeMeta {
  variant: BadgeVariant
  label: string
  /** Resalta el estado en curso sin depender solo del color. */
  dot?: boolean
}

/**
 * Badge por estado del listado: texto + color + `dot` en `ACTIVE`
 * (nunca color como único indicador). Valor desconocido → `neutral` crudo.
 */
export const ELECTION_STATUS_BADGE_META: Record<
  ElectionStatusKey,
  ElectionStatusBadgeMeta
> = {
  PENDING: { variant: 'warning', label: 'Pendiente' },
  CREATED: { variant: 'info', label: 'Creada' },
  ACTIVE: { variant: 'accent', label: 'Activa', dot: true },
  CLOSED: { variant: 'neutral', label: 'Cerrada' },
  PUBLISHED: { variant: 'success', label: 'Publicada' },
  CANCELED: { variant: 'error', label: 'Cancelada' },
}

/** Opciones del filtro `status` del listado (`value` = query param). */
export const ELECTION_STATUS_FILTER_OPTIONS: {
  value: string
  label: string
}[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'CREATED', label: 'Creada' },
  { value: 'ACTIVE', label: 'Activa' },
  { value: 'CLOSED', label: 'Cerrada' },
  { value: 'PUBLISHED', label: 'Publicada' },
  { value: 'CANCELED', label: 'Cancelada' },
]

/**
 * Badge para cualquier clave cruda de estado (p. ej. entradas de
 * `statusHistory`). Valor desconocido → `neutral` con la clave tal cual
 * (nunca se normaliza a otro estado).
 */
export function electionStatusBadgeMeta(
  status: string,
): ElectionStatusBadgeMeta {
  return (
    ELECTION_STATUS_BADGE_META[status as ElectionStatusKey] ?? {
      variant: 'neutral',
      label: status,
    }
  )
}

/** Motivos de los controles diferidos (sin endpoints ni ruta aún). */
export const ELECTION_RESULTS_TOOLTIP =
  'Consulta de resultados disponible en una versión futura'

export const ELECTION_ELECTORAL_ROLL_TOOLTIP =
  'Consulta del padrón de votantes de la elección disponible en una versión futura'

/** Descarga de la plantilla CSV del padrón: endpoint aún no disponible. */
export const ELECTION_ROLL_TEMPLATE_TOOLTIP =
  'La descarga de la plantilla estará disponible en una versión futura'

/** Acción de ciclo de vida de la vista de detalle (solo `ADMINISTRATOR`). */
export interface ElectionLifecycleAction {
  key: 'start' | 'close' | 'publish' | 'cancel'
  label: string
  icon: LucideIcon
  statuses: readonly ElectionStatusKey[]
}

/**
 * Acciones visibles según `currentStatus`. Cada una abre un
 * `ConfirmDialog` con los textos de `ELECTION_LIFECYCLE_CONFIRMATIONS` y
 * ejecuta la transición vía `electionService`.
 */
export const ELECTION_LIFECYCLE_ACTIONS: readonly ElectionLifecycleAction[] = [
  { key: 'start', label: 'Iniciar', icon: Play, statuses: ['CREATED'] },
  { key: 'close', label: 'Cerrar', icon: Square, statuses: ['ACTIVE'] },
  { key: 'publish', label: 'Publicar', icon: Megaphone, statuses: ['CLOSED'] },
  {
    key: 'cancel',
    label: 'Cancelar',
    icon: XCircle,
    statuses: ['PENDING', 'CREATED'],
  },
]

/** Copy del diálogo de confirmación de cada transición de ciclo de vida. */
export interface ElectionLifecycleConfirmation {
  title: string
  description: string
  confirmLabel: string
  loadingText: string
  successMessage: string
  destructive: boolean
}

export const ELECTION_LIFECYCLE_CONFIRMATIONS: Record<
  ElectionLifecycleAction['key'],
  ElectionLifecycleConfirmation
> = {
  start: {
    title: 'Iniciar elección',
    description:
      'Iniciar la elección abrirá el periodo de votación para los electores y esta acción no se puede deshacer.',
    confirmLabel: 'Iniciar elección',
    loadingText: 'Iniciando…',
    successMessage: 'Elección iniciada',
    destructive: false,
  },
  close: {
    title: 'Cerrar elección',
    description:
      'Cerrar la elección finaliza el periodo de votación: los electores ya no podrán emitir su voto y esta acción no se puede deshacer.',
    confirmLabel: 'Cerrar elección',
    loadingText: 'Cerrando…',
    successMessage: 'Elección cerrada',
    destructive: false,
  },
  publish: {
    title: 'Publicar elección',
    description:
      'Publicar la elección hace oficiales y visibles los resultados. Esta acción no se puede deshacer.',
    confirmLabel: 'Publicar elección',
    loadingText: 'Publicando…',
    successMessage: 'Elección publicada',
    destructive: false,
  },
  cancel: {
    title: 'Cancelar elección',
    description:
      'La elección quedará en estado Cancelada: no podrá iniciarse ni editarse y sus resultados no se publicarán. Esta acción no se puede deshacer.',
    confirmLabel: 'Cancelar elección',
    loadingText: 'Cancelando…',
    successMessage: 'Elección cancelada',
    destructive: true,
  },
}
