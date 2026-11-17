import { ShieldCheck } from 'lucide-react'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { AuthShell } from '@/shared/components/auth'
import { PasswordRecoveryFlow } from '@/modules/auth/components'

export function ManagementRecoverPage() {
  usePage('Recuperar contraseña de gestión')

  return (
    <AuthShell
      badge="Portal de gestión"
      icon={ShieldCheck}
      links={[
        {
          label: 'Volver al inicio de sesión',
          href: ROUTES.public.managementLogin,
        },
      ]}
    >
      <PasswordRecoveryFlow
        portal="management"
        loginHref={ROUTES.public.managementLogin}
        title="Recuperación de contraseña"
        subtitle="Recuperación compartida para administradores y auditores."
      />
    </AuthShell>
  )
}
