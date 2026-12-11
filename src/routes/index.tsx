import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AuthGuard, PublicOnlyGuard, RoleGuard } from '@/shared/components/auth'
import { ElectorLayout, ManagementLayout } from '@/shared/components/layouts'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { lazyImport } from './helpers/lazy'
import { LazilyLoaded } from './helpers/LazilyLoaded'
import { RootRedirect } from './helpers/RootRedirect'

const BallotPage = lazyImport(() =>
  import('@/pages/elector/BallotPage').then((m) => ({
    default: m.BallotPage,
  })),
)

const ElectorLoginPage = lazyImport(() =>
  import('@/pages/auth/ElectorLoginPage').then((m) => ({
    default: m.ElectorLoginPage,
  })),
)
const ElectorRecoverPage = lazyImport(() =>
  import('@/pages/auth/ElectorRecoverPage').then((m) => ({
    default: m.ElectorRecoverPage,
  })),
)
const ManagementLoginPage = lazyImport(() =>
  import('@/pages/auth/ManagementLoginPage').then((m) => ({
    default: m.ManagementLoginPage,
  })),
)
const ManagementRecoverPage = lazyImport(() =>
  import('@/pages/auth/ManagementRecoverPage').then((m) => ({
    default: m.ManagementRecoverPage,
  })),
)

const ElectorLandingPage = lazyImport(() =>
  import('@/pages/elector/ElectorLandingPage').then((m) => ({
    default: m.ElectorLandingPage,
  })),
)
const ElectorElectionPage = lazyImport(() =>
  import('@/pages/elector/ElectorElectionPage').then((m) => ({
    default: m.ElectorElectionPage,
  })),
)
const ElectorHistoryPage = lazyImport(() =>
  import('@/pages/elector/ElectorHistoryPage').then((m) => ({
    default: m.ElectorHistoryPage,
  })),
)
const ElectorCertificatesPage = lazyImport(() =>
  import('@/pages/elector/ElectorCertificatesPage').then((m) => ({
    default: m.ElectorCertificatesPage,
  })),
)
const ElectorGuidePage = lazyImport(() =>
  import('@/pages/elector/ElectorGuidePage').then((m) => ({
    default: m.ElectorGuidePage,
  })),
)

const ElectorResultsPage = lazyImport(() =>
  import('@/pages/elector/ElectorResultsPage').then((m) => ({
    default: m.ElectorResultsPage,
  })),
)

const DashboardPage = lazyImport(() =>
  import('@/pages/management/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
)
const ElectionsPage = lazyImport(() =>
  import('@/pages/management/ElectionsPage').then((m) => ({
    default: m.ElectionsPage,
  })),
)
const ElectionShowPage = lazyImport(() =>
  import('@/pages/management/ElectionShowPage').then((m) => ({
    default: m.ElectionShowPage,
  })),
)
const ElectionCreatePage = lazyImport(() =>
  import('@/pages/management/ElectionCreatePage').then((m) => ({
    default: m.ElectionCreatePage,
  })),
)
const ElectionEditPage = lazyImport(() =>
  import('@/pages/management/ElectionEditPage').then((m) => ({
    default: m.ElectionEditPage,
  })),
)
const ElectionElectoralRollPage = lazyImport(() =>
  import('@/pages/management/ElectionElectoralRollPage').then((m) => ({
    default: m.ElectionElectoralRollPage,
  })),
)
const ElectionResultsPage = lazyImport(() =>
  import('@/pages/management/ElectionResultsPage').then((m) => ({
    default: m.ElectionResultsPage,
  })),
)
const ElectionReportsPage = lazyImport(() =>
  import('@/pages/management/ElectionReportsPage').then((m) => ({
    default: m.ElectionReportsPage,
  })),
)
const CandidatesPage = lazyImport(() =>
  import('@/pages/management/CandidatesPage').then((m) => ({
    default: m.CandidatesPage,
  })),
)
const CandidateShowPage = lazyImport(() =>
  import('@/pages/management/CandidateShowPage').then((m) => ({
    default: m.CandidateShowPage,
  })),
)
const ElectorsPage = lazyImport(() =>
  import('@/pages/management/ElectorsPage').then((m) => ({
    default: m.ElectorsPage,
  })),
)
const ElectorsImportPage = lazyImport(() =>
  import('@/pages/management/ElectorsImportPage').then((m) => ({
    default: m.ElectorsImportPage,
  })),
)
const ElectorShowPage = lazyImport(() =>
  import('@/pages/management/ElectorShowPage').then((m) => ({
    default: m.ElectorShowPage,
  })),
)
const LogsPage = lazyImport(() =>
  import('@/pages/management/LogsPage').then((m) => ({ default: m.LogsPage })),
)
const SettingsLayout = lazyImport(() =>
  import('@/modules/settings').then((m) => ({ default: m.SettingsLayout })),
)
const SettingsAccessDenied = lazyImport(() =>
  import('@/modules/settings').then((m) => ({
    default: m.SettingsAccessDenied,
  })),
)
const SettingsUsersPage = lazyImport(() =>
  import('@/pages/management/settings/SettingsUsersPage').then((m) => ({
    default: m.SettingsUsersPage,
  })),
)
const SettingsAuditorsPage = lazyImport(() =>
  import('@/pages/management/settings/SettingsAuditorsPage').then((m) => ({
    default: m.SettingsAuditorsPage,
  })),
)

const NotFoundPage = lazyImport(() =>
  import('@/pages/error/NotFoundPage').then((m) => ({
    default: m.NotFoundPage,
  })),
)

const DesignTokensPage = lazyImport(() =>
  import('@/pages/dev/DesignTokensPage').then((m) => ({ default: m.default })),
)
const ComponentsShowcasePage = lazyImport(() =>
  import('@/pages/dev/ComponentsShowcasePage').then((m) => ({
    default: m.default,
  })),
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootRedirect />,
  },
  {
    path: ROUTES.public.electorLogin,
    element: (
      <PublicOnlyGuard>
        <LazilyLoaded component={ElectorLoginPage} />
      </PublicOnlyGuard>
    ),
  },
  {
    path: ROUTES.public.electorRecover,
    element: (
      <PublicOnlyGuard>
        <LazilyLoaded component={ElectorRecoverPage} />
      </PublicOnlyGuard>
    ),
  },
  {
    path: ROUTES.public.managementLogin,
    element: (
      <PublicOnlyGuard>
        <LazilyLoaded component={ManagementLoginPage} />
      </PublicOnlyGuard>
    ),
  },
  {
    path: ROUTES.public.managementRecover,
    element: (
      <PublicOnlyGuard>
        <LazilyLoaded component={ManagementRecoverPage} />
      </PublicOnlyGuard>
    ),
  },
  {
    path: '/dev/design-tokens',
    element: <LazilyLoaded component={DesignTokensPage} />,
  },
  {
    path: '/dev/components',
    element: <LazilyLoaded component={ComponentsShowcasePage} />,
  },
  {
    path: ROUTES.protected.elector.index,
    element: <ElectorLayout />,
    children: [
      { index: true, element: <LazilyLoaded component={ElectorLandingPage} /> },
      {
        path: 'elections/:id',
        element: <LazilyLoaded component={ElectorElectionPage} />,
      },
      {
        path: 'elections/:electionId/vote',
        element: <LazilyLoaded component={BallotPage} />,
      },
      {
        path: 'elections/:id/results',
        element: <LazilyLoaded component={ElectorResultsPage} />,
      },
      {
        path: 'history',
        element: <LazilyLoaded component={ElectorHistoryPage} />,
      },
      {
        path: 'certificates',
        element: <LazilyLoaded component={ElectorCertificatesPage} />,
      },
      { path: 'guide', element: <LazilyLoaded component={ElectorGuidePage} /> },
      {
        path: 'process',
        element: <LazilyLoaded component={BallotPage} />,
      },
    ],
  },
  {
    path: ROUTES.protected.management.index,
    element: <ManagementLayout />,
    children: [
      { index: true, element: <LazilyLoaded component={DashboardPage} /> },
      {
        path: 'elections',
        element: <LazilyLoaded component={ElectionsPage} />,
      },
      {
        path: 'elections/new',
        element: (
          <AuthGuard
            allowedRoles={[USER_ROLES.ADMINISTRATOR]}
            redirectTo={ROUTES.protected.management.elections}
          >
            <LazilyLoaded component={ElectionCreatePage} />
          </AuthGuard>
        ),
      },
      {
        path: 'elections/:id',
        element: <LazilyLoaded component={ElectionShowPage} />,
      },
      {
        path: 'elections/:id/edit',
        element: (
          <AuthGuard
            allowedRoles={[USER_ROLES.ADMINISTRATOR]}
            redirectTo={ROUTES.protected.management.elections}
          >
            <LazilyLoaded component={ElectionEditPage} />
          </AuthGuard>
        ),
      },
      {
        path: 'elections/:id/electoral-roll',
        element: (
          <AuthGuard
            allowedRoles={[USER_ROLES.ADMINISTRATOR]}
            redirectTo={ROUTES.protected.management.elections}
          >
            <LazilyLoaded component={ElectionElectoralRollPage} />
          </AuthGuard>
        ),
      },
      {
        path: 'elections/:id/results',
        element: <LazilyLoaded component={ElectionResultsPage} />,
      },
      {
        path: 'elections/:id/reports',
        element: <LazilyLoaded component={ElectionReportsPage} />,
      },
      {
        path: 'candidates',
        element: <LazilyLoaded component={CandidatesPage} />,
      },
      {
        path: 'candidates/:id',
        element: <LazilyLoaded component={CandidateShowPage} />,
      },
      { path: 'electors', element: <LazilyLoaded component={ElectorsPage} /> },
      {
        path: 'electors/:id',
        element: <LazilyLoaded component={ElectorShowPage} />,
      },
      {
        path: 'electors/import',
        element: (
          <AuthGuard
            allowedRoles={[USER_ROLES.ADMINISTRATOR]}
            redirectTo={ROUTES.protected.management.electors}
          >
            <LazilyLoaded component={ElectorsImportPage} />
          </AuthGuard>
        ),
      },
      { path: 'logs', element: <LazilyLoaded component={LogsPage} /> },
      {
        path: 'settings',
        element: (
          <RoleGuard
            allowedRoles={[USER_ROLES.ADMINISTRATOR]}
            redirectTo={ROUTES.public.managementLogin}
            deniedFallback={<LazilyLoaded component={SettingsAccessDenied} />}
          >
            <LazilyLoaded component={SettingsLayout} />
          </RoleGuard>
        ),
        children: [
          {
            index: true,
            element: (
              <Navigate
                to={ROUTES.protected.management.settingsUsers}
                replace
              />
            ),
          },
          {
            path: 'users',
            element: <LazilyLoaded component={SettingsUsersPage} />,
          },
          {
            path: 'auditors',
            element: <LazilyLoaded component={SettingsAuditorsPage} />,
          },
        ],
      },
    ],
  },
  {
    path: ROUTES.notFound,
    element: <LazilyLoaded component={NotFoundPage} />,
  },
])
