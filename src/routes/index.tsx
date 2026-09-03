import { createBrowserRouter } from 'react-router-dom'
import { PublicOnlyGuard } from '@/shared/components/auth'
import { ManagementLayout, VoterLayout } from '@/shared/components/layouts'
import { ROUTES } from '@/shared/config/constants'
import { lazyImport } from './helpers/lazy'
import { LazilyLoaded } from './helpers/LazilyLoaded'
import { RootRedirect } from './helpers/RootRedirect'

const VoterLoginPage = lazyImport(() =>
  import('@/pages/auth/VoterLoginPage').then((m) => ({
    default: m.VoterLoginPage,
  })),
)
const VoterRecoverPage = lazyImport(() =>
  import('@/pages/auth/VoterRecoverPage').then((m) => ({
    default: m.VoterRecoverPage,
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

const VoterLandingPage = lazyImport(() =>
  import('@/pages/voter/VoterLandingPage').then((m) => ({
    default: m.VoterLandingPage,
  })),
)
const VoterElectionPage = lazyImport(() =>
  import('@/pages/voter/VoterElectionPage').then((m) => ({
    default: m.VoterElectionPage,
  })),
)
const VoterHistoryPage = lazyImport(() =>
  import('@/pages/voter/VoterHistoryPage').then((m) => ({
    default: m.VoterHistoryPage,
  })),
)
const VoterGuidePage = lazyImport(() =>
  import('@/pages/voter/VoterGuidePage').then((m) => ({
    default: m.VoterGuidePage,
  })),
)
const VoterProcessPage = lazyImport(() =>
  import('@/pages/voter/VoterProcessPage').then((m) => ({
    default: m.VoterProcessPage,
  })),
)
const VoterResultsPage = lazyImport(() =>
  import('@/pages/voter/VoterResultsPage').then((m) => ({
    default: m.VoterResultsPage,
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
const CandidatesPage = lazyImport(() =>
  import('@/pages/management/CandidatesPage').then((m) => ({
    default: m.CandidatesPage,
  })),
)
const VotersPage = lazyImport(() =>
  import('@/pages/management/VotersPage').then((m) => ({
    default: m.VotersPage,
  })),
)
const LogsPage = lazyImport(() =>
  import('@/pages/management/LogsPage').then((m) => ({ default: m.LogsPage })),
)
const SettingsPage = lazyImport(() =>
  import('@/pages/management/SettingsPage').then((m) => ({
    default: m.SettingsPage,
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
    path: ROUTES.public.voterLogin,
    element: (
      <PublicOnlyGuard>
        <LazilyLoaded component={VoterLoginPage} />
      </PublicOnlyGuard>
    ),
  },
  {
    path: ROUTES.public.voterRecover,
    element: (
      <PublicOnlyGuard>
        <LazilyLoaded component={VoterRecoverPage} />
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
    path: ROUTES.protected.voter.index,
    element: <VoterLayout />,
    children: [
      { index: true, element: <LazilyLoaded component={VoterLandingPage} /> },
      {
        path: 'elections/:id',
        element: <LazilyLoaded component={VoterElectionPage} />,
      },
      {
        path: 'history',
        element: <LazilyLoaded component={VoterHistoryPage} />,
      },
      { path: 'guide', element: <LazilyLoaded component={VoterGuidePage} /> },
      {
        path: 'process',
        element: <LazilyLoaded component={VoterProcessPage} />,
      },
      {
        path: 'results',
        element: <LazilyLoaded component={VoterResultsPage} />,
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
        element: <LazilyLoaded component={ElectionCreatePage} />,
      },
      {
        path: 'elections/:id',
        element: <LazilyLoaded component={ElectionShowPage} />,
      },
      {
        path: 'elections/:id/edit',
        element: <LazilyLoaded component={ElectionEditPage} />,
      },
      {
        path: 'candidates',
        element: <LazilyLoaded component={CandidatesPage} />,
      },
      { path: 'voters', element: <LazilyLoaded component={VotersPage} /> },
      { path: 'logs', element: <LazilyLoaded component={LogsPage} /> },
      { path: 'settings', element: <LazilyLoaded component={SettingsPage} /> },
    ],
  },
  {
    path: ROUTES.notFound,
    element: <LazilyLoaded component={NotFoundPage} />,
  },
])
