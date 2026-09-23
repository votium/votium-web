import { useEffect, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { FieldErrors, FieldValues, Path } from 'react-hook-form'
import {
  Alert,
  Button,
  Input,
  Modal,
  SkeletonText,
  notify,
} from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import { useElector } from '../hooks'
import { IDENTIFICATION_MAX_LENGTH, updateElectorSchema } from '../schemas'
import type { UpdateElectorFormData } from '../schemas'
import { updateElector } from '../services'
import type { ElectorDetail, UpdateElectorPayload } from '../types'

const ELECTOR_FORM_ERROR_MESSAGES: Record<string, string> = {}

function electorFormErrorMessage(error: ApiError): string {
  if (error.code) {
    const mapped = ELECTOR_FORM_ERROR_MESSAGES[error.code]
    if (mapped) return mapped
  }
  if (error.status === 400) return ERROR_MESSAGES.electorInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.electorRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

interface FieldRef {
  path: Path<UpdateElectorFormData>
  id: string
}

const FORM_FIELDS: readonly FieldRef[] = [
  { path: 'firstName', id: 'firstName' },
  { path: 'lastName', id: 'lastName' },
  { path: 'identification', id: 'identification' },
  { path: 'studentCode', id: 'studentCode' },
  { path: 'programCode', id: 'programCode' },
  { path: 'email', id: 'email' },
]

function hasErrorAtPath<T extends FieldValues>(
  errors: FieldErrors<T>,
  path: Path<T>,
): boolean {
  const parts = path.split('.')
  let node: unknown = errors
  for (const part of parts) {
    if (!node || typeof node !== 'object') return false
    node = (node as Record<string, unknown>)[part]
  }
  return Boolean(node)
}

function toFormDefaults(elector: ElectorDetail): UpdateElectorFormData {
  return {
    firstName: elector.firstName,
    lastName: elector.lastName,
    identification: elector.identification,
    studentCode: elector.studentCode,
    programCode: elector.programCode,
    email: elector.email,
  }
}

interface ElectorFormModalProps {
  electorId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function ElectorFormModal({
  electorId,
  open,
  onOpenChange,
  onSuccess,
}: ElectorFormModalProps) {
  const { elector, isLoading, error, reload } = useElector(electorId)

  const defaultValues = useMemo<UpdateElectorFormData>(
    () =>
      elector
        ? toFormDefaults(elector)
        : {
            firstName: '',
            lastName: '',
            identification: '',
            studentCode: '',
            programCode: '',
            email: '',
          },
    [elector],
  )

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<UpdateElectorFormData>({
    resolver: zodResolver(updateElectorSchema),
    defaultValues,
  })

  useEffect(() => {
    if (elector) reset(defaultValues)
  }, [elector, defaultValues, reset])

  const { run, isLoading: isSaving } = useAsyncAction(
    async (data: UpdateElectorFormData) => {
      if (!elector) return
      const payload: UpdateElectorPayload = {
        firstName: data.firstName,
        lastName: data.lastName,
        identification: data.identification,
        studentCode: data.studentCode ?? elector.studentCode,
        programCode: data.programCode,
        email: data.email,
      }
      await updateElector(elector.id, payload)
    },
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success('Votante actualizado correctamente')
        onSuccess()
      },
      onError: (err) => {
        applyServerErrors(
          err,
          setError,
          FORM_FIELDS.map((field) => field.path),
        )
      },
    },
  )

  const handleSubmitForm = handleSubmit(
    (data) => void run(data),
    (validationErrors) => {
      const firstField = FORM_FIELDS.find((field) =>
        hasErrorAtPath(validationErrors, field.path),
      )
      if (firstField) {
        document.getElementById(firstField.id)?.focus({ preventScroll: true })
      }
    },
  )

  const showForm = !isLoading && !error && elector != null

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Editar votante"
      description="Actualiza la información del votante."
      size="xl"
      footer={
        showForm ? (
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="elector-form"
              isLoading={isSaving}
              loadingText="Guardando…"
            >
              Guardar cambios
            </Button>
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Cargando votante…</p>
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonText key={index} lines={1} />
            ))}
          </div>
        </div>
      ) : error || !elector ? (
        <>
          <Alert variant="error" title="No se pudo cargar el votante">
            {error ? electorFormErrorMessage(error) : ''}
          </Alert>
          <div className="mt-3">
            <Button variant="secondary" onClick={reload}>
              Reintentar
            </Button>
          </div>
        </>
      ) : (
        <form
          id="elector-form"
          className="space-y-4"
          noValidate
          onSubmit={handleSubmitForm}
        >
          <fieldset className="space-y-4">
            <legend className="text-base font-semibold text-neutral-900">
              Votante
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="firstName"
                label="Nombres"
                placeholder="Nombres del votante"
                error={errors.firstName?.message}
                required
                autoComplete="given-name"
                {...register('firstName')}
              />
              <Input
                id="lastName"
                label="Apellidos"
                placeholder="Apellidos del votante"
                error={errors.lastName?.message}
                required
                autoComplete="family-name"
                {...register('lastName')}
              />
              <Input
                id="identification"
                label="Número de identificación"
                placeholder="Solo números"
                error={errors.identification?.message}
                required
                inputMode="numeric"
                maxLength={IDENTIFICATION_MAX_LENGTH}
                {...register('identification')}
              />
              <Input
                id="studentCode"
                label="Código de estudiante"
                placeholder="9 dígitos"
                error={errors.studentCode?.message}
                inputMode="numeric"
                maxLength={9}
                {...register('studentCode', { disabled: true })}
              />
              <Input
                id="programCode"
                label="Código de programa"
                placeholder="4 dígitos"
                error={errors.programCode?.message}
                required
                inputMode="numeric"
                maxLength={4}
                {...register('programCode')}
              />
              <Input
                id="email"
                label="Correo electrónico"
                placeholder="correo@ejemplo.com"
                error={errors.email?.message}
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                {...register('email')}
              />
            </div>
          </fieldset>

          {errors.root?.serverError?.message && (
            <Alert variant="error">{errors.root.serverError.message}</Alert>
          )}
        </form>
      )}
    </Modal>
  )
}

export type { ElectorFormModalProps }
