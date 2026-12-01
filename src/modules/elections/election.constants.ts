import type { Path } from 'react-hook-form'
import {
  Flag,
  Megaphone,
  Play,
  Square,
  UserCheck,
  Vote,
  XCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { BadgeVariant } from '@/shared/components/ui'
import type { ElectionBasicInfoFormData } from './schemas'
import type {
  ElectionStatusKey,
  ElectionWizardStep,
  ElectorElectionCategoryKey,
} from './types'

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
  {
    id: 'review',
    title: 'Resumen y confirmación',
    description:
      'Revisa la configuración completa y finaliza la creación de la elección.',
  },
]

export const BASIC_INFO_STEP_INDEX = 0
export const CANDIDACIES_STEP_INDEX = 1
export const ELECTORAL_ROLL_STEP_INDEX = 2
export const REVIEW_STEP_INDEX = 3

/**
 * Vocabulario de estados del ciclo de vida de una elección
 * (`docs/DESIGN_SYSTEM.md` §15.1). Se declara aquí porque los módulos son
 * autónomos: no se importa desde `modules/dashboard`.
 */
export const ELECTION_STATUS_LABELS: Record<ElectionStatusKey, string> = {
  PENDING: 'Pendiente',
  FINALIZING: 'Finalizando',
  SYNC_ERROR: 'Error de sincronización',
  CREATED: 'Creada',
  ACTIVE: 'Activa',
  CLOSED: 'Cerrada',
  PUBLISHED: 'Publicada',
  CANCELLED: 'Cancelada',
}

/** Variante visual de cada estado (vocabulario heredado del dashboard). */
export interface ElectionStatusBadgeMeta {
  variant: BadgeVariant
  label: string
  /** Resalta el estado en curso sin depender solo del color. */
  dot?: boolean
}

/**
 * Badge por estado del listado: texto + color + `dot` en `ACTIVE` y `FINALIZING`
 * (nunca color como único indicador). Valor desconocido → `neutral` crudo.
 */
export const ELECTION_STATUS_BADGE_META: Record<
  ElectionStatusKey,
  ElectionStatusBadgeMeta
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

/** Opciones del filtro `status` del listado (`value` = query param). */
export const ELECTION_STATUS_FILTER_OPTIONS: {
  value: string
  label: string
}[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'FINALIZING', label: 'Finalizando' },
  { value: 'SYNC_ERROR', label: 'Error de sincronización' },
  { value: 'CREATED', label: 'Creada' },
  { value: 'ACTIVE', label: 'Activa' },
  { value: 'CLOSED', label: 'Cerrada' },
  { value: 'PUBLISHED', label: 'Publicada' },
  { value: 'CANCELLED', label: 'Cancelada' },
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

/**
 * Disponibilidad de resultados en el portal del votante: solo cuando la
 * elección fue publicada. La vista administrativa mantiene su propia regla.
 */
export function isElectionResultsAvailable(status: ElectionStatusKey): boolean {
  return status === 'PUBLISHED'
}

/** Textos compartidos cuando todavía no hay resultados publicados. */
export const ELECTION_RESULTS_UNAVAILABLE_TITLE =
  'Los resultados aún no están disponibles'
export const ELECTION_RESULTS_UNAVAILABLE_MESSAGE =
  'Se mostrarán cuando el proceso electoral sea publicado oficialmente.'

/** Regla compartida para habilitar la participación en una elección. */
export function canVoteInElection(
  status: ElectionStatusKey,
  hasVoted: boolean,
): boolean {
  return status === 'ACTIVE' && !hasVoted
}

/**
 * Estados que se consultan para construir la instantánea del votante.
 * `FINALIZING` y `SYNC_ERROR` se excluyen: son propios de la gestión
 * administrativa y no pertenecen a ninguna categoría.
 */
export const ELECTOR_ELECTION_ALL_STATUSES: readonly ElectionStatusKey[] = [
  'PENDING',
  'CREATED',
  'ACTIVE',
  'CLOSED',
  'PUBLISHED',
  'CANCELLED',
]

/** Orden de las categorías en las pestañas. */
export const ELECTOR_ELECTION_CATEGORY_KEYS: readonly ElectorElectionCategoryKey[] =
  ['participations', 'available', 'finished']

export interface ElectorElectionCategoryMeta {
  key: ElectorElectionCategoryKey
  label: string
  /** Etiqueta corta para la pestaña. */
  tabLabel: string
  description: string
  emptyTitle: string
  emptyDescription: string
  icon: LucideIcon
  contributingStatuses: readonly ElectionStatusKey[]
}

/**
 * Metadatos de las tres categorías. «Mis participaciones» se alimenta de todos
 * los estados porque `hasVoted` tiene prioridad; las otras dos son excluyentes.
 */
export const ELECTOR_ELECTION_CATEGORY_META: Record<
  ElectorElectionCategoryKey,
  ElectorElectionCategoryMeta
> = {
  participations: {
    key: 'participations',
    label: 'Mis participaciones',
    tabLabel: 'Mis participaciones',
    description:
      'Consulta los procesos electorales en los que has participado.',
    emptyTitle: 'Aún no tienes participaciones',
    emptyDescription:
      'Aquí aparecerán las elecciones en las que hayas registrado tu voto.',
    icon: UserCheck,
    contributingStatuses: ELECTOR_ELECTION_ALL_STATUSES,
  },
  available: {
    key: 'available',
    label: 'Elecciones disponibles',
    tabLabel: 'Disponibles',
    description:
      'Participa en los procesos electorales que se encuentran habilitados.',
    emptyTitle: 'No hay elecciones disponibles',
    emptyDescription:
      'Actualmente no tienes procesos electorales habilitados para participar. Vuelve pronto.',
    icon: Vote,
    contributingStatuses: ['CREATED', 'ACTIVE'],
  },
  finished: {
    key: 'finished',
    label: 'Elecciones finalizadas',
    tabLabel: 'Finalizadas',
    description:
      'Consulta el historial de los procesos electorales que han concluido.',
    emptyTitle: 'No hay elecciones finalizadas',
    emptyDescription:
      'Cuando los procesos electorales concluyan, podrás consultarlos aquí.',
    icon: Flag,
    contributingStatuses: ['CLOSED', 'PUBLISHED'],
  },
}

/** Filas por página al recorrer cada estado del backend. */
export const ELECTOR_ELECTIONS_SNAPSHOT_LIMIT = 100

/** Solicitudes simultáneas al recuperar páginas restantes de un estado. */
export const ELECTOR_ELECTIONS_SNAPSHOT_CONCURRENCY = 4

/** Nombre de fallback de la plantilla CSV del padrón (si el backend no envía `Content-Disposition`). */
export const ELECTION_ROLL_TEMPLATE_FILE_NAME = 'plantilla_padron_eleccion.csv'

/** Identificadores de las pestañas del Paso 3 (selección manual / CSV). */
export const ELECTORAL_ROLL_TAB_MANUAL = 'manual'
export const ELECTORAL_ROLL_TAB_CSV = 'csv'

/** Páginas de 100 filas al recorrer el padrón ya registrado (set de protección). */
export const ELECTORAL_ROLL_REGISTERED_FETCH_LIMIT = 100

/** Opciones del filtro de estado del listado manual (`value` = query param). */
export const ELECTORAL_ROLL_STATUS_FILTER_OPTIONS: {
  value: string
  label: string
}[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE', label: 'Inactivo' },
]

/** Copy de la selección por página y su persistencia entre filtros/páginas. */
export const ELECTION_ROLL_SELECTION_NOTE =
  'El botón «Seleccionar todos» de la cabecera marca solo los votantes de la página visible, aunque apliques filtros: la selección se conserva al cambiar de página, filtros o pestañas hasta que guardes o la quites.'

/** Copy sobre la protección de los votantes ya inscritos en el padrón. */
export const ELECTION_ROLL_PROTECTED_NOTE =
  'Los votantes ya registrados en esta elección aparecen marcados y protegidos: quitarlos de esta lista requiere confirmación y los elimina del padrón.'

/** Copy del diálogo de confirmación para quitar un votante registrado. */
export const ELECTION_ROLL_REMOVE_CONFIRMATION = {
  title: 'Quitar votante del padrón',
  description:
    'El votante dejará de pertenecer al padrón de esta elección y podrás volver a seleccionarlo más adelante. Esta acción no se puede deshacer desde el wizard.',
  confirmLabel: 'Quitar del padrón',
  loadingText: 'Quitando…',
} as const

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
    confirmLabel: 'Cancelar',
    loadingText: 'Cancelando…',
    successMessage: 'Elección cancelada',
    destructive: true,
  },
}

/**
 * Copy del `ConfirmDialog` de «Finalizar elección» (paso 4 del wizard):
 * el `POST /finalize` es el hito `PENDING → CREATED`.
 */
export const ELECTION_FINALIZE_CONFIRMATION = {
  title: 'Finalizar elección',
  description:
    'Al confirmar, la elección pasará al estado Finalizando mientras se procesa. Si el proceso termina correctamente, quedará en estado Creada y lista para iniciarse. Esta acción no se puede deshacer desde el wizard.',
  confirmLabel: 'Finalizar',
  loadingText: 'Finalizando…',
  successMessage:
    'Se está finalizando la elección, por favor espera unos minutos',
  destructive: false,
} as const
