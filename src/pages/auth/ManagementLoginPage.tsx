import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { usePage } from '@/shared/hooks/usePage'
import { ROUTES } from '@/shared/config/constants'
import { managementLogin } from '@/modules/auth'
import type { MfaPending } from '@/modules/auth'
import type { LoginFormData } from '@/modules/auth/schemas'
import { notify } from '@/shared/components/ui'
import { AuthShell } from '@/shared/components/auth'
import { LoginForm, MfaVerification } from '@/modules/auth/components'
import {
  MFA_SESSION_KEY,
  readSession,
  removeSession,
  writeSession,
} from '@/shared/lib/sessionStorage'

export function ManagementLoginPage() {
  const [mfa, setMfa] = useState<MfaPending | null>(() =>
    readSession<MfaPending>(MFA_SESSION_KEY),
  )
  const wasOnMfa = useRef(false)

  usePage(mfa ? 'Verificar tu cuenta' : 'Inicio de sesión de gestión')

  useEffect(() => {
    if (wasOnMfa.current && !mfa) {
      document
        .getElementById('management-login-title')
        ?.focus({ preventScroll: true })
    }
    wasOnMfa.current = Boolean(mfa)
  }, [mfa])

  async function handleCredentials(data: LoginFormData): Promise<void> {
    const pending = await managementLogin(data)
    notify.success('Se envió un código de verificación a tu correo.')
    writeSession(MFA_SESSION_KEY, pending)
    setMfa(pending)
  }

  function handleBack(): void {
    if (!mfa) return
    removeSession(MFA_SESSION_KEY)
    setMfa(null)
  }

  return (
    <AuthShell
      badge="Portal de gestión"
      links={
        mfa
          ? []
          : [
              {
                label: 'Recuperar contraseña',
                href: ROUTES.public.managementRecover,
              },
              {
                variant: 'outline',
                description: '¿Eres elector?',
                label: 'Ir al portal electoral',
                href: ROUTES.public.electorLogin,
                icon: <ArrowRight />,
              },
            ]
      }
    >
      {mfa ? (
        <MfaVerification mfa={mfa} onBack={handleBack} onExpired={handleBack} />
      ) : (
        <>
          <h1
            id="management-login-title"
            tabIndex={-1}
            className="text-center text-3xl font-bold text-neutral-900 focus:outline-none"
          >
            Inicio de sesión
          </h1>
          <p className="mt-2 text-center text-sm text-neutral-600">
            Acceso compartido para administradores y auditores.
          </p>
          <LoginForm
            onSubmit={handleCredentials}
            submitLabel="Iniciar sesión"
            submittingLabel="Iniciando sesión…"
          />
        </>
      )}
    </AuthShell>
  )
}
