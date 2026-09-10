import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Alert, Button, Input, PasswordInput } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import { loginSchema } from '../schemas'
import type { LoginFormData } from '../schemas'

const LOGIN_FIELDS = ['email', 'password'] as const

interface LoginFormProps {
  onSubmit: (data: LoginFormData) => Promise<void>
  submitLabel?: string
  submittingLabel?: string
}

export function LoginForm({
  onSubmit,
  submitLabel = 'Iniciar sesión',
  submittingLabel = 'Iniciando sesión…',
}: LoginFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const { run, isLoading } = useAsyncAction(onSubmit, {
    onError: (err) => applyServerErrors(err, setError, LOGIN_FIELDS),
  })

  const handleSubmitForm = handleSubmit(
    (data) => run(data),
    (validationErrors) => {
      const firstField = LOGIN_FIELDS.find((field) => validationErrors[field])
      if (firstField) {
        document.getElementById(firstField)?.focus({ preventScroll: true })
      }
    },
  )

  return (
    <form
      className="mt-8 space-y-4"
      autoComplete="on"
      noValidate
      onSubmit={handleSubmitForm}
    >
      {errors.root?.serverError?.message && (
        <Alert variant="error">{errors.root.serverError.message}</Alert>
      )}
      <Input
        id="email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        placeholder="Correo electrónico"
        required
        {...register('email')}
      />
      <PasswordInput
        id="password"
        label="Contraseña"
        autoComplete="current-password"
        error={errors.password?.message}
        placeholder="Contraseña"
        required
        {...register('password')}
      />
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading}
        isLoading={isLoading}
        loadingText={submittingLabel}
      >
        {submitLabel}
      </Button>
    </form>
  )
}

export type { LoginFormProps }
