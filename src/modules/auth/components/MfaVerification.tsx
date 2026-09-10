import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Input, Note, notify } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { buildError, normalizeError } from '@/shared/lib/api'
import {
  MFA_CODE_LENGTH,
  MFA_CODE_TTL_SECONDS,
  MFA_RESEND_COOLDOWN_MS,
} from '@/shared/config/constants'
import { getCurrentUser, resendMfaCode, verifyMfa } from '../services'
import type { MfaPending } from '../services'
import { mfaCodeSchema } from '../schemas'
import type { MfaCodeFormData } from '../schemas'
import { roleHome } from '@/shared/utils/routes'
import {
  MFA_SESSION_KEY,
  removeSession,
  writeSession,
} from '@/shared/lib/sessionStorage'
import { useAuthStore } from '@/shared/stores/useAuthStore'
import type { ApiError } from '@/shared/types/api.types'

const MFA_EXPIRED_CODES: ReadonlySet<string> = new Set([
  'SESSION_EXPIRED',
  'INVALID_SESSION',
  'EXPIRED_CODE',
])

const GENERIC_INVALID_CODE =
  'Código inválido. Revisa tu correo e inténtalo de nuevo.'
const GENERIC_EXPIRED =
  'Tu sesión de verificación expiró. Inicia sesión nuevamente.'

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

function secondsUntil(expiresAt: number): number {
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
}

interface MfaVerificationProps {
  mfa: MfaPending
  onBack: () => void
  onExpired?: (message?: string) => void
  verifyFn?: typeof verifyMfa
  resendFn?: typeof resendMfaCode
  meFn?: typeof getCurrentUser
  sessionKey?: string
}

function classifyMfaError(error: ApiError): {
  message?: string
  expired: boolean
} {
  if (error.causedByCancel) return { expired: false }
  if (error.code && MFA_EXPIRED_CODES.has(error.code)) {
    return { expired: true, message: GENERIC_EXPIRED }
  }
  if (!error.code && error.status === 401) {
    return { expired: true, message: GENERIC_EXPIRED }
  }
  if (
    error.type === 'network' ||
    error.type === 'timeout' ||
    (error.status !== undefined && error.status >= 500)
  ) {
    return { expired: false, message: error.message }
  }
  return { expired: false, message: GENERIC_INVALID_CODE }
}

export function MfaVerification({
  mfa,
  onBack,
  onExpired,
  verifyFn = verifyMfa,
  resendFn = resendMfaCode,
  meFn = getCurrentUser,
  sessionKey = MFA_SESSION_KEY,
}: MfaVerificationProps) {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const cooldownTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(
    null,
  )
  const expiryTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(
    null,
  )
  const expiresAtRef = useRef<number>(
    mfa.expiresAt && mfa.expiresAt > 0 ? mfa.expiresAt : 0,
  )
  const cooldownUntilRef = useRef<number>(
    mfa.resendCooldownUntil && mfa.resendCooldownUntil > 0
      ? mfa.resendCooldownUntil
      : 0,
  )
  const [serverError, setServerError] = useState<string | null>(null)
  const [resendStatus, setResendStatus] = useState<
    'idle' | 'sending' | 'error'
  >('idle')
  const [resendError, setResendError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [remaining, setRemaining] = useState(MFA_CODE_TTL_SECONDS)

  const expired = remaining <= 0

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (expiresAtRef.current === 0) {
      expiresAtRef.current = Date.now() + MFA_CODE_TTL_SECONDS * 1000
    }
    expiryTimerRef.current = window.setInterval(() => {
      const next = secondsUntil(expiresAtRef.current)
      setRemaining(next)
      if (next <= 0 && expiryTimerRef.current !== null) {
        window.clearInterval(expiryTimerRef.current)
        expiryTimerRef.current = null
      }
    }, 1000)
    return () => {
      if (expiryTimerRef.current !== null) {
        window.clearInterval(expiryTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (cooldownUntilRef.current === 0) return
    setCooldown(secondsUntil(cooldownUntilRef.current))
    cooldownTimerRef.current = window.setInterval(() => {
      const next = secondsUntil(cooldownUntilRef.current)
      setCooldown(next)
      if (next <= 0) {
        cooldownUntilRef.current = 0
        if (cooldownTimerRef.current !== null) {
          window.clearInterval(cooldownTimerRef.current)
          cooldownTimerRef.current = null
        }
      }
    }, 1000)
    return () => {
      if (cooldownTimerRef.current !== null) {
        window.clearInterval(cooldownTimerRef.current)
        cooldownTimerRef.current = null
      }
    }
  }, [])

  useEffect(
    () => () => {
      if (cooldownTimerRef.current !== null) {
        window.clearInterval(cooldownTimerRef.current)
      }
    },
    [],
  )

  async function completeVerification(data: MfaCodeFormData): Promise<void> {
    const token = await verifyFn({
      sessionId: mfa.sessionId,
      code: data.code,
    })
    const user = await meFn(token)
    if (!user) {
      throw buildError('business', 'No se pudo cargar tu sesión.')
    }
    removeSession(sessionKey)
    setAuth(user, token)
    navigate(roleHome(user.role), { replace: true })
  }

  const { run, isLoading } = useAsyncAction(completeVerification, {
    onError: (error) => {
      const { message, expired } = classifyMfaError(error)
      if (expired) {
        if (onExpired) {
          onExpired(message)
        } else if (message) {
          setServerError(message)
        }
        return
      }
      if (message) setServerError(message)
    },
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MfaCodeFormData>({
    resolver: zodResolver(mfaCodeSchema),
  })

  const onSubmit = handleSubmit(
    (data) => {
      setServerError(null)
      void run(data)
    },
    () => {
      document.getElementById('mfa-code')?.focus({ preventScroll: true })
    },
  )

  function startCooldown(): void {
    const until = Date.now() + MFA_RESEND_COOLDOWN_MS
    cooldownUntilRef.current = until
    setCooldown(Math.ceil(MFA_RESEND_COOLDOWN_MS / 1000))
    writeSession(sessionKey, {
      ...mfa,
      expiresAt: expiresAtRef.current,
      resendCooldownUntil: until,
    })
    if (cooldownTimerRef.current !== null) {
      window.clearInterval(cooldownTimerRef.current)
    }
    cooldownTimerRef.current = window.setInterval(() => {
      const next = secondsUntil(cooldownUntilRef.current)
      setCooldown(next)
      if (next <= 0) {
        cooldownUntilRef.current = 0
        if (cooldownTimerRef.current !== null) {
          window.clearInterval(cooldownTimerRef.current)
          cooldownTimerRef.current = null
        }
      }
    }, 1000)
  }

  async function handleResend(): Promise<void> {
    setResendStatus('sending')
    setResendError(null)
    try {
      await resendFn(mfa.sessionId)
      setResendStatus('idle')
      notify.success('Se envió un nuevo código a tu correo.')
      expiresAtRef.current = Date.now() + MFA_CODE_TTL_SECONDS * 1000
      setRemaining(secondsUntil(expiresAtRef.current))
      startCooldown()
    } catch (caught) {
      const error = normalizeError(caught)
      const { message, expired } = classifyMfaError(error)
      if (expired) {
        setResendStatus('idle')
        if (onExpired) {
          onExpired(message)
        } else if (message) {
          setResendError(message)
        }
        return
      }
      setResendStatus('error')
      setResendError(
        message ?? 'No se pudo reenviar el código. Inténtalo de nuevo.',
      )
    }
  }

  const resendDisabled = resendStatus === 'sending' || cooldown > 0

  return (
    <>
      <p className="text-primary-500 text-sm font-semibold">Paso 2 de 2</p>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-1 text-3xl font-bold text-neutral-900 focus:outline-none"
      >
        Código de verificación
      </h1>
      {expired ? (
        <Alert variant="warning" className="mt-4">
          El código ha expirado. Solicita un código nuevo o vuelve a iniciar
          sesión.
        </Alert>
      ) : (
        <Note variant="info" className="mt-4">
          El código expira en {formatTime(remaining)}.
        </Note>
      )}
      <form className="mt-6 space-y-4" noValidate onSubmit={onSubmit}>
        {serverError && <Alert variant="error">{serverError}</Alert>}
        <Input
          id="mfa-code"
          label="Código"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={MFA_CODE_LENGTH}
          placeholder={`Ingresa el código de ${MFA_CODE_LENGTH} dígitos`}
          error={errors.code?.message}
          required
          {...register('code')}
          onBeforeInput={(event) => {
            const data = (event.nativeEvent as InputEvent).data
            if (data !== null && data !== undefined && !/^\d+$/.test(data)) {
              event.preventDefault()
            }
          }}
        />
        <Button
          type="submit"
          className="w-full"
          disabled={isLoading}
          isLoading={isLoading}
          loadingText="Verificando…"
        >
          Verificar
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={resendDisabled}
          isLoading={resendStatus === 'sending'}
          loadingText="Enviando…"
          onClick={() => void handleResend()}
        >
          {cooldown > 0
            ? `Reenviar código (${formatTime(cooldown)})`
            : 'Reenviar código'}
        </Button>
      </form>
      {resendStatus === 'error' && resendError && (
        <Alert variant="error" className="mt-4">
          {resendError}
        </Alert>
      )}
      <div className="mt-6 flex justify-center border-t border-neutral-200 pt-5">
        <button
          type="button"
          onClick={onBack}
          className="focus-visible:ring-primary-500 text-primary-500 hover:bg-primary-50 inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-medium transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al inicio de sesión
        </button>
      </div>
    </>
  )
}

export type { MfaVerificationProps }
