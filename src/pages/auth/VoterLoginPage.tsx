import { Link } from 'react-router-dom'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { LoginForm } from '@/modules/auth/components'

export function VoterLoginPage() {
  usePage('Portal electoral')

  async function handleCredentials(): Promise<void> {
    return
  }

  return (
    <CenteredPage>
      <h1 className="text-3xl font-bold text-neutral-900">Portal electoral</h1>
      <p className="mt-2 text-neutral-600">
        Inicia sesión para acceder a tu portal electoral.
      </p>
      <LoginForm onSubmit={handleCredentials} />
      <p className="mt-4 text-sm text-neutral-600">
        ¿Olvidaste tu contraseña?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.voterRecover}
        >
          Recupérala
        </Link>
      </p>
      <p className="mt-2 text-sm text-neutral-600">
        ¿Eres parte de la gestión electoral?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.managementLogin}
        >
          Ir al portal de gestión
        </Link>
      </p>
    </CenteredPage>
  )
}
