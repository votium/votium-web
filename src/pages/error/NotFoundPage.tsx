import { Link } from 'react-router-dom'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'

export function NotFoundPage() {
  const { user } = useAuth()
  const role = user?.role
  usePage('Page not found')

  const homeTarget =
    role === USER_ROLES.ELECTOR
      ? ROUTES.protected.elector.index
      : role === USER_ROLES.ADMINISTRATOR || role === USER_ROLES.AUDITOR
        ? ROUTES.protected.management.dashboard
        : ROUTES.public.electorLogin

  const homeLabel =
    role === USER_ROLES.ELECTOR
      ? 'Go to your elector portal'
      : role === USER_ROLES.ADMINISTRATOR || role === USER_ROLES.AUDITOR
        ? 'Go to the management portal'
        : 'Go to login'

  return (
    <CenteredPage className="text-center">
      <p className="text-primary-500 text-sm font-semibold tracking-wide uppercase">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-neutral-900">
        Page not found
      </h1>
      <p className="mt-3 text-neutral-600">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to={homeTarget}
        className="focus-visible:ring-ring bg-primary-500 hover:bg-primary-600 mt-8 inline-block rounded-md px-5 py-2.5 font-medium text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {homeLabel}
      </Link>
    </CenteredPage>
  )
}
