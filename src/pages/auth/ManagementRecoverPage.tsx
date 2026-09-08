import { Link } from 'react-router-dom'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { RecoverForm } from '@/modules/auth/components'

export function ManagementRecoverPage() {
  usePage('Recuperar contraseña de gestión')

  return (
    <CenteredPage>
      <h1 className="text-3xl font-bold text-neutral-900">
        Recuperación de contraseña de gestión
      </h1>
      <p className="mt-2 text-neutral-600">
        Recuperación compartida para administradores y auditores.
      </p>
      <RecoverForm onSubmit={async () => {}} />
      <p className="mt-4 text-sm text-neutral-600">
        ¿Recordaste tu contraseña?{' '}
        <Link
          className="focus-visible:ring-primary-500 text-primary-500 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
          to={ROUTES.public.managementLogin}
        >
          Volver al inicio de sesión
        </Link>
      </p>
    </CenteredPage>
  )
}
