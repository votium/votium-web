export const ROUTES = {
  public: {
    electorLogin: '/login',
    electorRecover: '/login/recover',
    managementLogin: '/management/login',
    managementRecover: '/management/login/recover',
  },
  protected: {
    elector: {
      index: '/portal',
      election: '/portal/elections/:id',
      electionVote: '/portal/elections/:electionId/vote',
      electionResults: '/portal/elections/:id/results',
      history: '/portal/history',
      guide: '/portal/guide',
      certificates: '/portal/certificates',
      process: '/portal/process',
    },
    management: {
      index: '/management',
      dashboard: '/management',
      elections: '/management/elections',
      electionShow: '/management/elections/:id',
      electionCreate: '/management/elections/new',
      electionEdit: '/management/elections/:id/edit',
      electionElectoralRoll: '/management/elections/:id/electoral-roll',
      electionResults: '/management/elections/:id/results',
      electionReports: '/management/elections/:id/reports',
      candidates: '/management/candidates',
      candidateShow: '/management/candidates/:id',
      electors: '/management/electors',
      electorShow: '/management/electors/:id',
      electorsImport: '/management/electors/import',
      logs: '/management/logs',
      settings: '/management/settings',
      settingsUsers: '/management/settings/users',
      settingsAuditors: '/management/settings/auditors',
    },
  },
  notFound: '*',
} as const

export const USER_ROLES = {
  ELECTOR: 'ELECTOR',
  ADMINISTRATOR: 'ADMINISTRATOR',
  AUDITOR: 'AUDITOR',
} as const

export const API_ENDPOINTS = {
  auth: {
    login: '/api/v1/auth/login',
    mfaVerify: '/api/v1/auth/mfa/verify',
    mfaResend: '/api/v1/auth/mfa/resend',
    logout: '/api/v1/auth/logout',
    me: '/api/v1/auth/me',
    forgotPassword: '/api/v1/auth/forgot-password',
    resetPassword: '/api/v1/auth/reset-password',
  },
  electorAuth: {
    login: '/api/v1/auth/electors/login',
    loginDirect: '/api/v1/auth/electors/login-direct',
    mfaVerify: '/api/v1/auth/electors/mfa/verify',
    mfaResend: '/api/v1/auth/electors/mfa/resend',
    me: '/api/v1/auth/electors/me',
    forgotPassword: '/api/v1/auth/electors/forgot-password',
    resetPassword: '/api/v1/auth/electors/reset-password',
  },
  candidates: {
    root: '/api/v1/candidates',
  },
  elections: {
    root: '/api/v1/elections',
  },
  electors: {
    root: '/api/v1/electors',
    import: '/api/v1/electors/import',
    templateCsv: '/api/v1/electors/template/csv',
    upcomingElections: '/api/v1/electors/me/elections/upcoming',
    participation: '/api/v1/electors/me/participation',
    meElections: '/api/v1/electors/me/elections',
    meCertificates: '/api/v1/electors/me/certificates',
  },
  dashboard: {
    summary: '/api/v1/dashboard/summary',
    electionsStatus: '/api/v1/dashboard/elections/status',
    upcoming: '/api/v1/dashboard/elections/upcoming',
    recentActivity: '/api/v1/dashboard/activity/recent',
  },
  reports: {
    participation: '/api/v1/reports/elections/:electionId/participation',
    participationByProgram:
      '/api/v1/reports/elections/:electionId/participation/programs',
    lifecycle: '/api/v1/reports/elections/:electionId/lifecycle',
  },
  logs: {
    root: '/api/v1/logs',
  },
  users: {
    root: '/api/v1/users',
  },
  voting: {
    root: '/api/v1/vote-processing/elections',
  },
} as const

// TODO: sustituir por el id del rol resuelto desde `GET /api/v1/roles`
// cuando ese endpoint exista.
export const TEMPORARY_ADMINISTRATOR_ROLE_ID =
  'ae3407c9-de18-433b-8f74-b9f5ab370654' as const

// TODO: sustituir por el id del rol AUDITOR resuelto desde `GET /api/v1/roles`
// cuando ese endpoint exista.
export const TEMPORARY_AUDITOR_ROLE_ID =
  'fcda6b62-5932-483a-a2ea-ab56a16f7626' as const

export const MFA_CODE_LENGTH = 6 as const

export const MFA_CODE_TTL_SECONDS = 5 * 60

export const MFA_RESEND_COOLDOWN_MS = 3 * 60 * 1000

export const PASSWORD_RECOVERY_CODE_LENGTH = 6 as const

export const PASSWORD_RECOVERY_CODE_TTL_SECONDS = 15 * 60

export const PASSWORD_RECOVERY_RESEND_COOLDOWN_MS = 60_000

export const ELECTOR_CSV_REQUIRED_COLUMNS: readonly string[] = [
  'firstName',
  'lastName',
  'studentCode',
  'programCode',
  'email',
] as const

export const ELECTOR_CSV_MAX_SIZE_BYTES = 5 * 1024 * 1024

export const ELECTOR_CSV_ACCEPT = '.csv, text/csv'

export const ELECTOR_CSV_TEMPLATE_FILE_NAME = 'plantilla_carga_votantes.csv'

export const ELECTOR_IMPORT_TIMEOUT_MS = 120_000

export const SAFE_ERROR_CODES: readonly string[] = [
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'SESSION_EXPIRED',
] as const

export const ERROR_MESSAGES = {
  network: 'Unable to reach the server. Check your connection and try again.',
  timeout: 'The request timed out. Please try again.',
  forbidden: 'You do not have permission to perform this action.',
  notFound: 'The requested resource was not found.',
  conflict:
    'Ya existe un registro con ese código de estudiante o número de identificación.',
  candidateAlreadyActive: 'El candidato ya se encuentra activo.',
  candidateEmailAlreadyRegistered: 'El correo electrónico ya está registrado.',
  candidateInActiveElection:
    'No se puede desactivar el candidato porque está asociado a una elección activa.',
  candidateInvalidIdFormat: 'Formato de identificador inválido.',
  candidateNotFound: 'El candidato no fue encontrado.',
  candidateRequiresAdmin:
    'Debes tener rol de administrador para realizar esta acción.',
  candidacyConflict:
    'El candidato ya está agregado a la elección o la elección ya no está pendiente.',
  candidacyDeleteConflict:
    'La elección ya no está pendiente; la candidatura no se puede quitar.',
  candidacyInvalidData:
    'Los datos de la candidatura no son válidos. Inténtalo de nuevo.',
  candidacyNotFound: 'La elección o la candidatura no fue encontrada.',
  candidacyRequiresAdmin:
    'Debes tener rol de administrador para realizar esta acción.',
  dashboardInvalidDays: 'El período debe ser de 30, 60 o 90 días.',
  electionInvalidData:
    'Los datos de la elección no son válidos. Revisa el formulario e inténtalo de nuevo.',
  electionInvalidIdFormat: 'Formato de identificador inválido.',
  electionInvalidState:
    'La elección ya no se encuentra en el estado requerido para esta acción.',
  electionNameConflict: 'Ya existe una elección con ese nombre.',
  electionNotFound: 'La elección no fue encontrada.',
  electionRequiresAdmin:
    'Debes tener rol de administrador para realizar esta acción.',
  electorAlreadyActive: 'El votante ya se encuentra activo.',
  electorInActiveElection:
    'No se puede desactivar el votante porque está incluido en el padrón de una elección pendiente o en curso.',
  electorInvalidIdFormat: 'Formato de identificador inválido.',
  electorNotFound: 'El votante no fue encontrado.',
  electorRequiresAdmin:
    'Debes tener rol de administrador para realizar esta acción.',
  certificatesRequiresElector:
    'No tienes permisos para consultar estos certificados.',
  userEmailAlreadyRegistered: 'El correo electrónico ya está registrado.',
  userInvalidIdFormat: 'Formato de identificador inválido.',
  userSelfDisable: 'No puedes desactivar tu propia cuenta.',
  userNotFound: 'El usuario no fue encontrado.',
  userRequiresAdmin:
    'Debes tener rol de administrador para realizar esta acción.',
  auditorLastActive: 'Debe existir al menos un auditor activo en el sistema.',
  auditorNotActivatable:
    'El auditor ya se encuentra desactivado o no se puede activar.',
  auditorNotDeletable: 'El auditor ya fue eliminado o no se puede eliminar.',
  recoveryCodeInvalid:
    'El código es inválido o expiró. Solicita uno nuevo o revisa el código más reciente.',
  recoveryCodeExpired: 'El código expiró. Solicita uno nuevo.',
  recoveryCodeAlreadyUsed: 'Este código ya fue utilizado. Solicita uno nuevo.',
  recoveryCodeResent: 'Se envió un nuevo código.',
  recoveryPasswordUpdated: 'Tu contraseña se actualizó correctamente.',
  tooManyRequests: 'Too many requests. Please try again shortly.',
  server: 'Something went wrong. Please try again.',
  unexpected: 'An unexpected error occurred. Please try again.',
} as const

export const LOG_EXPORT_PAGE_SIZE = 100 as const

export const LOG_EXPORT_SHEET_NAME = 'Registros' as const

export const LOG_EXPORT_FILE_PREFIX = 'registros-actividad' as const

export const EXCEL_CELL_MAX_LENGTH = 32_767 as const

export const CERTIFICATE_FILE_PREFIX = 'certificado-votium' as const
