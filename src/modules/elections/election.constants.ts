import type { Path } from 'react-hook-form'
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
}
