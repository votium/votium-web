import type { RouteObject } from 'react-router-dom'
import { lazyImport } from './helpers/lazy'
import { LazilyLoaded } from './helpers/LazilyLoaded'

const AnonymousVotePage = lazyImport(() =>
  import('@/pages/elector/AnonymousVotePage').then((m) => ({
    default: m.AnonymousVotePage,
  })),
)
const AnonymousResultsPage = lazyImport(() =>
  import('@/pages/elector/AnonymousResultsPage').then((m) => ({
    default: m.AnonymousResultsPage,
  })),
)

// Child routes of the elector portal that are always registered.
export function anonymousVotingRoutes(): RouteObject[] {
  return [
    {
      path: 'elections/:id/vote',
      element: <LazilyLoaded component={AnonymousVotePage} />,
    },
    {
      path: 'elections/:id/results',
      element: <LazilyLoaded component={AnonymousResultsPage} />,
    },
  ]
}

// Laboratory route. The caller registers it only when VITE_LAB_MODE is 'true'. The lazy import
// lives inside this function, so a build that never calls it does not ship the laboratory code.
export function anonymousLabRoute(): RouteObject {
  const AnonymousVoteLabPage = lazyImport(() =>
    import('@/pages/elector/AnonymousVoteLabPage').then((m) => ({
      default: m.AnonymousVoteLabPage,
    })),
  )
  return {
    path: 'elections/:id/vote/lab',
    element: <LazilyLoaded component={AnonymousVoteLabPage} />,
  }
}
