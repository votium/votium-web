import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Input,
  Note,
  PasswordInput,
} from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import {
  ERROR_MESSAGES,
  PASSWORD_RECOVERY_CODE_LENGTH,
  PASSWORD_RECOVERY_CODE_TTL_SECONDS,
  PASSWORD_RECOVERY_RESEND_COOLDOWN_MS,
} from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { requestPasswordRecovery, resetPassword } from '../services'
import {
  recoverSchema,
  recoveryCodeSchema,
  resetPasswordSchema,
} from '../schemas'
import type {
  RecoverFormData,
  RecoveryCodeFormData,
  ResetPasswordFormData,
} from '../schemas'
import type {
  MessageResponseDTO,
  RecoveryPortal,
  ResetPasswordRequestDTO,
} from '../types'

type RecoveryStep = 'email' | 'sent' | 'code' | 'password' | 'success'

interface PasswordRecoveryFlowProps {
  portal: RecoveryPortal
  loginHref: string
  title: string
  subtitle?: string
}

type ResetErrorAction = 'code' | 'restart'

interface ResetErrorState {
  message: string
  actions: ResetErrorAction[]
}

const STEP_NUMBER: Partial<Record<RecoveryStep, number>> = {
  email: 1,
  sent: 2,
  code: 3,
  password: 4,
}

const GENERIC_SENT_MESSAGE =
  'Si existe una cuenta con ese correo, enviamos un código de recuperación.'
const RETRY_MESSAGE =
  'No pudimos comunicarnos con el servidor. Revisa tu conexión e inténtalo de nuevo.'
const GENERAL_MESSAGE = 'Revisa la información e inténtalo de nuevo.'

const PASSWORD_FIELDS = ['newPassword', 'confirmPassword'] as const
const EMAIL_FIELDS = ['email'] as const

const linkButtonClasses =
  'focus-visible:ring-primary-500 text-primary-500 hover:bg-primary-50 inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-medium transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none'

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

function secondsUntil(timestamp: number): number {
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000))
}

function nextCodeWindow(): { expiresAt: number; cooldownUntil: number } {
  const now = Date.now()
  return {
    expiresAt: now + PASSWORD_RECOVERY_CODE_TTL_SECONDS * 1000,
    cooldownUntil: now + PASSWORD_RECOVERY_RESEND_COOLDOWN_MS,
  }
}

function isRetryable(error: ApiError): boolean {
  return (
    error.type === 'network' ||
    error.type === 'timeout' ||
    (error.status !== undefined && error.status >= 500)
  )
}

function recoveryErrorMessage(error: ApiError): string {
  switch (error.code) {
    case 'RECOVERY_CODE_INVALID':
      return ERROR_MESSAGES.recoveryCodeInvalid
    case 'RECOVERY_CODE_EXPIRED':
      return ERROR_MESSAGES.recoveryCodeExpired
    case 'RECOVERY_CODE_ALREADY_USED':
      return ERROR_MESSAGES.recoveryCodeAlreadyUsed
  }
  if (isRetryable(error)) return RETRY_MESSAGE
  return GENERAL_MESSAGE
}

function blockNonDigits(event: React.FormEvent<HTMLInputElement>): void {
  const data = (event.nativeEvent as InputEvent).data
  if (data !== null && data !== undefined && !/^\d+$/.test(data)) {
    event.preventDefault()
  }
}

export function PasswordRecoveryFlow({
  portal,
  loginHref,
  title,
  subtitle,
}: PasswordRecoveryFlowProps) {
  const navigate = useNavigate()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const isFirstRender = useRef(true)

  const [step, setStep] = useState<RecoveryStep>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [expiresAt, setExpiresAt] = useState(0)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [remaining, setRemaining] = useState(PASSWORD_RECOVERY_CODE_TTL_SECONDS)
  const [cooldown, setCooldown] = useState(0)
  const [invalidCodeAttempts, setInvalidCodeAttempts] = useState(0)
  const [resendNotice, setResendNotice] = useState<string | null>(null)
  const [resendError, setResendError] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [resetError, setResetError] = useState<ResetErrorState | null>(null)

  const emailForm = useForm<RecoverFormData>({
    resolver: zodResolver(recoverSchema),
    defaultValues: { email: '' },
  })
  const codeForm = useForm<RecoveryCodeFormData>({
    resolver: zodResolver(recoveryCodeSchema),
    defaultValues: { code: '' },
  })
  const passwordForm = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  // Focus the step heading whenever the step changes (not on first mount, to
  // keep the page's initial focus behaviour).
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  // Single interval driving both countdowns while the code is in use.
  useEffect(() => {
    if (step !== 'code' && step !== 'password') return
    const tick = () => {
      setRemaining(secondsUntil(expiresAt))
      setCooldown(secondsUntil(cooldownUntil))
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [step, expiresAt, cooldownUntil])

  function startCodeWindow(): void {
    const codeWindow = nextCodeWindow()
    setExpiresAt(codeWindow.expiresAt)
    setCooldownUntil(codeWindow.cooldownUntil)
    setRemaining(PASSWORD_RECOVERY_CODE_TTL_SECONDS)
    setCooldown(Math.ceil(PASSWORD_RECOVERY_RESEND_COOLDOWN_MS / 1000))
  }

  function goToEmail(): void {
    emailForm.reset({ email })
    setRequestError(null)
    setResetError(null)
    setStep('email')
  }

  function goToCode(): void {
    setResetError(null)
    setStep('code')
  }

  const requestAction = useAsyncAction<MessageResponseDTO, [string]>(
    (value) => requestPasswordRecovery(portal, value),
    {
      onError: (err) => {
        applyServerErrors(err, emailForm.setError, EMAIL_FIELDS)
        if (isRetryable(err)) setRequestError(RETRY_MESSAGE)
        else if (!err.fields?.length) setRequestError(GENERAL_MESSAGE)
        if (err.fields?.length) {
          emailForm.setFocus('email')
        }
      },
    },
  )

  const resendAction = useAsyncAction<MessageResponseDTO, []>(
    () => requestPasswordRecovery(portal, email),
    {
      onSuccess: () => {
        startCodeWindow()
        codeForm.reset({ code: '' })
        setCode('')
        setResendError(null)
        setResendNotice(ERROR_MESSAGES.recoveryCodeResent)
      },
      onError: (err) => {
        setResendNotice(null)
        setResendError(recoveryErrorMessage(err))
      },
    },
  )

  const resetAction = useAsyncAction<
    MessageResponseDTO,
    [ResetPasswordRequestDTO]
  >((payload) => resetPassword(portal, payload), {
    onSuccess: () => {
      setEmail('')
      setCode('')
      setExpiresAt(0)
      setCooldownUntil(0)
      setInvalidCodeAttempts(0)
      setResendNotice(null)
      setResetError(null)
      emailForm.reset({ email: '' })
      codeForm.reset({ code: '' })
      passwordForm.reset({ newPassword: '', confirmPassword: '' })
      setStep('success')
    },
    onError: (err) => {
      switch (err.code) {
        case 'RECOVERY_CODE_INVALID': {
          const attempts = invalidCodeAttempts + 1
          setInvalidCodeAttempts(attempts)
          setResetError({
            message: recoveryErrorMessage(err),
            actions: attempts >= 2 ? ['code', 'restart'] : ['code'],
          })
          return
        }
        case 'RECOVERY_CODE_EXPIRED':
        case 'RECOVERY_CODE_ALREADY_USED':
          setResetError({
            message: recoveryErrorMessage(err),
            actions: ['restart'],
          })
          return
      }
      if (err.fields?.length) {
        applyServerErrors(err, passwordForm.setError, PASSWORD_FIELDS)
        return
      }
      setResetError({ message: recoveryErrorMessage(err), actions: [] })
    },
  })

  const onEmailSubmit = emailForm.handleSubmit(
    async (data) => {
      setRequestError(null)
      const result = await requestAction.run(data.email)
      if (result === undefined) return
      setEmail(data.email)
      startCodeWindow()
      codeForm.reset({ code: '' })
      setCode('')
      setInvalidCodeAttempts(0)
      setResendNotice(null)
      setResendError(null)
      setResetError(null)
      setStep('sent')
    },
    () => emailForm.setFocus('email'),
  )

  const onCodeSubmit = codeForm.handleSubmit(
    (data) => {
      setCode(data.code)
      setResetError(null)
      setStep('password')
    },
    () => codeForm.setFocus('code'),
  )

  const onPasswordSubmit = passwordForm.handleSubmit(
    (data) => {
      setResetError(null)
      void resetAction.run({ email, code, newPassword: data.newPassword })
    },
    (errors) => {
      passwordForm.setFocus(
        errors.newPassword ? 'newPassword' : 'confirmPassword',
      )
    },
  )

  const stepNumber = STEP_NUMBER[step]
  const expired = remaining <= 0

  function renderHeading(text: string, description?: string) {
    return (
      <>
        {stepNumber !== undefined && (
          <p className="text-primary-500 text-center text-sm font-semibold">
            Paso {stepNumber} de 4
          </p>
        )}
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-1 text-center text-3xl font-bold text-neutral-900 focus:outline-none"
        >
          {text}
        </h1>
        {description && (
          <p className="mt-2 text-center text-sm text-neutral-600">
            {description}
          </p>
        )}
      </>
    )
  }

  if (step === 'email') {
    return (
      <>
        {renderHeading(title, subtitle)}
        <form className="mt-8 space-y-4" noValidate onSubmit={onEmailSubmit}>
          {requestError && <Alert variant="error">{requestError}</Alert>}
          <Input
            id="recover-email"
            label="Correo electrónico"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="correo@ejemplo.com"
            required
            error={emailForm.formState.errors.email?.message}
            {...emailForm.register('email')}
          />
          <Button
            type="submit"
            className="w-full"
            disabled={requestAction.isLoading}
            isLoading={requestAction.isLoading}
            loadingText="Enviando…"
          >
            Enviar código
          </Button>
        </form>
      </>
    )
  }

  if (step === 'sent') {
    return (
      <>
        {renderHeading('Revisa tu correo')}
        <Alert variant="success" role="status" className="mt-6">
          {GENERIC_SENT_MESSAGE}
        </Alert>
        <Note variant="info" className="mt-4">
          El código tiene {PASSWORD_RECOVERY_CODE_LENGTH} dígitos y vence en{' '}
          {PASSWORD_RECOVERY_CODE_TTL_SECONDS / 60} minutos.
        </Note>
        <div className="mt-6 space-y-3">
          <Button
            type="button"
            className="w-full"
            onClick={() => setStep('code')}
          >
            Continuar
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={goToEmail}
          >
            Usar otro correo
          </Button>
        </div>
      </>
    )
  }

  if (step === 'code') {
    return (
      <>
        {renderHeading(
          'Ingresa el código',
          `Escribe el código de ${PASSWORD_RECOVERY_CODE_LENGTH} dígitos que enviamos a tu correo.`,
        )}
        {expired ? (
          <Alert variant="warning" className="mt-4">
            {ERROR_MESSAGES.recoveryCodeExpired}
          </Alert>
        ) : (
          <Note variant="info" className="mt-4">
            El código expira en {formatTime(remaining)}.
          </Note>
        )}
        {resendNotice && (
          <>
            <Alert variant="success" role="status" className="mt-4">
              {resendNotice}
            </Alert>
            <Note variant="info" className="mt-2">
              Usa el código más reciente; el anterior dejó de ser válido.
            </Note>
          </>
        )}
        <form className="mt-6 space-y-4" noValidate onSubmit={onCodeSubmit}>
          <Input
            id="recovery-code"
            label="Código"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={PASSWORD_RECOVERY_CODE_LENGTH}
            placeholder={`Ingresa el código de ${PASSWORD_RECOVERY_CODE_LENGTH} dígitos`}
            required
            error={codeForm.formState.errors.code?.message}
            {...codeForm.register('code')}
            onBeforeInput={blockNonDigits}
          />
          <Button type="submit" className="w-full" disabled={expired}>
            Continuar
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={resendAction.isLoading || cooldown > 0}
            isLoading={resendAction.isLoading}
            loadingText="Enviando…"
            onClick={() => void resendAction.run()}
          >
            {cooldown > 0
              ? `Reenviar código (${formatTime(cooldown)})`
              : expired
                ? 'Solicitar un código nuevo'
                : 'Reenviar código'}
          </Button>
        </form>
        {resendError && (
          <Alert variant="error" className="mt-4">
            {resendError}
          </Alert>
        )}
        <div className="mt-6 flex justify-center border-t border-neutral-200 pt-5">
          <button
            type="button"
            onClick={goToEmail}
            className={linkButtonClasses}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Cambiar correo
          </button>
        </div>
      </>
    )
  }

  if (step === 'password') {
    const { errors } = passwordForm.formState
    return (
      <>
        {renderHeading(
          'Nueva contraseña',
          'Crea una contraseña segura para tu cuenta.',
        )}
        <form className="mt-6 space-y-4" noValidate onSubmit={onPasswordSubmit}>
          {resetError && (
            <Alert variant="error">
              <p>{resetError.message}</p>
              {resetError.actions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {resetError.actions.includes('code') && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={goToCode}
                    >
                      Volver al código
                    </Button>
                  )}
                  {resetError.actions.includes('restart') && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={goToEmail}
                    >
                      Solicitar un código nuevo
                    </Button>
                  )}
                </div>
              )}
            </Alert>
          )}
          {errors.root?.serverError?.message && (
            <Alert variant="error">{errors.root.serverError.message}</Alert>
          )}
          <PasswordInput
            id="newPassword"
            label="Nueva contraseña"
            autoComplete="new-password"
            required
            error={errors.newPassword?.message}
            {...passwordForm.register('newPassword')}
          />
          <PasswordInput
            id="confirmPassword"
            label="Confirmar contraseña"
            autoComplete="new-password"
            required
            error={errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
          <Note variant="info">
            <p>La contraseña debe tener:</p>
            <ul className="mt-1 list-disc pl-5">
              <li>Al menos 8 caracteres.</li>
              <li>Una letra minúscula y una mayúscula.</li>
              <li>Al menos un número.</li>
              <li>Al menos un carácter especial.</li>
              <li>Coincidir con la confirmación.</li>
            </ul>
          </Note>
          <Button
            type="submit"
            className="w-full"
            disabled={resetAction.isLoading}
            isLoading={resetAction.isLoading}
            loadingText="Actualizando…"
          >
            Restablecer contraseña
          </Button>
        </form>
        <div className="mt-6 flex justify-center border-t border-neutral-200 pt-5">
          <button
            type="button"
            onClick={goToCode}
            className={linkButtonClasses}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al código
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      {renderHeading('Contraseña actualizada')}
      <Alert variant="success" role="status" className="mt-6">
        {ERROR_MESSAGES.recoveryPasswordUpdated}
      </Alert>
      <Button
        type="button"
        className="mt-6 w-full"
        onClick={() => navigate(loginHref, { replace: true })}
      >
        Ir al inicio de sesión
      </Button>
    </>
  )
}

export type { PasswordRecoveryFlowProps }
