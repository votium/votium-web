import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Alert, Button, Input } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { recoverSchema } from '../schemas'
import type { RecoverFormData } from '../schemas'

interface RecoverFormProps {
  onSubmit: (data: RecoverFormData) => Promise<void>
  submitLabel?: string
  submittingLabel?: string
}

export function RecoverForm({
  onSubmit,
  submitLabel = 'Enviar instrucciones',
  submittingLabel = 'Enviando…',
}: RecoverFormProps) {
  const [sent, setSent] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RecoverFormData>({
    resolver: zodResolver(recoverSchema),
  })

  const { run, isLoading, error } = useAsyncAction(
    async (data: RecoverFormData) => {
      await onSubmit(data)
      setSent(true)
    },
    {
      onError: (err) => {
        if (err.fields?.length) {
          err.fields.forEach((fieldError) => {
            setError(fieldError.field as keyof RecoverFormData, {
              message: fieldError.message,
            })
          })
        }
      },
    },
  )

  if (sent) {
    return (
      <div className="mt-8">
        <Alert variant="success" role="status">
          Si existe una cuenta con ese correo, las instrucciones de recuperación
          están en camino. Revisa tu bandeja de entrada.
        </Alert>
      </div>
    )
  }

  return (
    <form
      className="mt-8 space-y-4"
      noValidate
      onSubmit={handleSubmit((data) => void run(data))}
    >
      {error && !error.fields?.length && (
        <Alert variant="error">{error.message}</Alert>
      )}
      <Input
        id="recover-email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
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

export type { RecoverFormProps }
