export const ROUTES = {
  public: {
    voterLogin: '/login',
    voterRecover: '/login/recover',
    managementLogin: '/management/login',
    managementRecover: '/management/login/recover',
  },
  protected: {
    voter: {
      index: '/portal',
      election: '/portal/elections/:id',
      history: '/portal/history',
      guide: '/portal/guide',
      process: '/portal/process',
      results: '/portal/results',
    },
    management: {
      index: '/management',
      dashboard: '/management',
      elections: '/management/elections',
      electionShow: '/management/elections/:id',
      electionCreate: '/management/elections/new',
      electionEdit: '/management/elections/:id/edit',
      candidates: '/management/candidates',
      voters: '/management/voters',
      logs: '/management/logs',
      settings: '/management/settings',
    },
  },
  notFound: '*',
} as const

export const USER_ROLES = {
  voter: 'voter',
  admin: 'admin',
  auditor: 'auditor',
} as const

export const API_ENDPOINTS = {
  auth: {
    login: '/api/v1/auth/login',
    mfaVerify: '/api/v1/auth/mfa/verify',
    mfaResend: '/api/v1/auth/mfa/resend',
    logout: '/api/v1/auth/logout',
    me: '/api/v1/auth/me',
  },
} as const

export const ADMIN_ONLY_MANAGEMENT_PAGES: readonly string[] = [
  ROUTES.protected.management.settings,
]
