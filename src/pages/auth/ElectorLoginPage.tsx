import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Vote } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { usePage } from '@/shared/hooks/usePage'
import { envConfig } from '@/shared/config/env.config'
import { buildError, normalizeError } from '@/shared/lib/api'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import { roleHome } from '@/shared/utils/routes'
import { ROUTES } from '@/shared/config/constants'
import { electorLogin, electorLoginDirect } from '@/modules/auth'
import type { MfaPending } from '@/modules/auth'
import type { LoginFormData } from '@/modules/auth/schemas'
import { notify } from '@/shared/components/ui'
import { AuthShell } from '@/shared/components/auth'
import { LoginForm, MfaVerification } from '@/modules/auth/components'
import {
  electorGetCurrentUser,
  electorResendMfaCode,
  electorVerifyMfa,
} from '@/modules/auth'
import {
  ELECTOR_MFA_SESSION_KEY,
  readSession,
  removeSession,
  writeSession,
} from '@/shared/lib/sessionStorage'

const DIRECT_LOGIN_DISABLED = 'El inicio de sesión directo no está habilitado.'

export function ElectorLoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [mfa, setMfa] = useState<MfaPending | null>(() =>
    readSession<MfaPending>(ELECTOR_MFA_SESSION_KEY),
  )
  const wasOnMfa = useRef(false)

  usePage(mfa ? 'Verificar tu cuenta' : 'Inicio de sesión del portal electoral')

  useEffect(() => {
    if (wasOnMfa.current && !mfa) {
      document
        .getElementById('elector-login-title')
        ?.focus({ preventScroll: true })
    }
    wasOnMfa.current = Boolean(mfa)
  }, [mfa])

  async function handleDirectLogin(data: LoginFormData): Promise<void> {
    let token: string
    try {
      token = await electorLoginDirect(data)
    } catch (caught) {
      const error = normalizeError(caught)
      if (error.status === 404) {
        throw buildError('business', DIRECT_LOGIN_DISABLED, { status: 404 })
      }
      throw error
    }
    const user = await electorGetCurrentUser(token)
    if (!user) throw buildError('business', 'No se pudo cargar tu sesión.')
    setAuth(user, token)
    navigate(roleHome(user.role), { replace: true })
  }

  async function handleCredentials(data: LoginFormData): Promise<void> {
    if (envConfig.electorDirectLogin) {
      await handleDirectLogin(data)
      return
    }
    const pending = await electorLogin(data)
    notify.success('Se envió un código de verificación a tu correo.')
    writeSession(ELECTOR_MFA_SESSION_KEY, pending)
    setMfa(pending)
  }

  function handleBack(): void {
    if (!mfa) return
    removeSession(ELECTOR_MFA_SESSION_KEY)
    setMfa(null)
  }

  return (
    <AuthShell
      badge="Portal electoral"
      icon={Vote}
      variant="primary"
      links={
        mfa
          ? []
          : [
              {
                label: 'Recuperar contraseña',
                href: ROUTES.public.electorRecover,
              },
              {
                variant: 'outline',
                description: '¿Eres parte de la gestión electoral?',
                label: 'Ir al portal de gestión',
                href: ROUTES.public.managementLogin,
                icon: <ArrowRight />,
              },
            ]
      }
    >
      {mfa ? (
        <MfaVerification
          mfa={mfa}
          onBack={handleBack}
          onExpired={handleBack}
          verifyFn={electorVerifyMfa}
          resendFn={electorResendMfaCode}
          meFn={electorGetCurrentUser}
          sessionKey={ELECTOR_MFA_SESSION_KEY}
        />
      ) : (
        <>
          <h1
            id="elector-login-title"
            tabIndex={-1}
            className="text-center text-3xl font-bold text-neutral-900 focus:outline-none"
          >
            Inicio de sesión
          </h1>
          <p className="mt-2 text-center text-sm text-neutral-600">
            Accede a tu portal electoral con tu correo electrónico.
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
