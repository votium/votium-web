import { Vote } from 'lucide-react'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { AuthShell } from '@/shared/components/auth'
import { PasswordRecoveryFlow } from '@/modules/auth/components'

export function ElectorRecoverPage() {
  usePage('Recuperar contraseña de elector')

  return (
    <AuthShell
      badge="Portal electoral"
      icon={Vote}
      variant="primary"
      links={[
        {
          label: 'Volver al inicio de sesión',
          href: ROUTES.public.electorLogin,
        },
      ]}
    >
      <PasswordRecoveryFlow
        portal="elector"
        loginHref={ROUTES.public.electorLogin}
        title="Recuperación de contraseña de elector"
        subtitle="Ingresa tu correo y te enviaremos un código de recuperación."
      />
    </AuthShell>
  )
}
