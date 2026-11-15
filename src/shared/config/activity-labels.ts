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
