import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { FieldErrors, FieldValues, Path } from 'react-hook-form'
import {
  Alert,
  Button,
  Input,
  Modal,
  PasswordInput,
  notify,
} from '@/shared/components/ui'
import {
  ERROR_MESSAGES,
  TEMPORARY_AUDITOR_ROLE_ID,
} from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import { createUserSchema, NAME_MAX_LENGTH, PASSWORD_RULES } from '../schemas'
import type { CreateUserFormData } from '../schemas'
import { createUser } from '../services'
import type { CreateUserPayload } from '../types'

interface FieldRef {
  path: Path<CreateUserFormData>
  id: string
}

const FORM_FIELDS: readonly FieldRef[] = [
  { path: 'firstName', id: 'firstName' },
  { path: 'lastName', id: 'lastName' },
  { path: 'email', id: 'email' },
  { path: 'password', id: 'password' },
  { path: 'confirmPassword', id: 'confirmPassword' },
]

const DEFAULT_VALUES: CreateUserFormData = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
}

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

interface AuditorFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AuditorFormModal({
  open,
  onOpenChange,
  onSuccess,
}: AuditorFormModalProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const { run, isLoading } = useAsyncAction(
    async (data: CreateUserFormData) => {
      const payload: CreateUserPayload = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        // TODO: sustituir por el id del rol AUDITOR resuelto desde
        // `GET /api/v1/roles` cuando ese endpoint exista.
        roleId: TEMPORARY_AUDITOR_ROLE_ID,
        status: 'ACTIVE',
      }
      await createUser(payload)
    },
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success('Auditor creado correctamente')
        onSuccess()
      },
      onError: (err) => {
        if (err.status === 409 && !err.fields?.length) {
          setError('root.serverError', {
            type: 'server',
            message: ERROR_MESSAGES.userEmailAlreadyRegistered,
          })
          return
        }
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

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Crear auditor"
      description="Registra un nuevo usuario con rol de auditor en el sistema."
      size="md"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="auditor-form"
            isLoading={isLoading}
            loadingText="Creando…"
          >
            Crear auditor
          </Button>
        </>
      }
    >
      <form
        id="auditor-form"
        className="space-y-4"
        noValidate
        onSubmit={handleSubmitForm}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="firstName"
            label="Nombres"
            placeholder="Nombres del auditor"
            error={errors.firstName?.message}
            required
            autoComplete="given-name"
            maxLength={NAME_MAX_LENGTH}
            {...register('firstName')}
          />
          <Input
            id="lastName"
            label="Apellidos"
            placeholder="Apellidos del auditor"
            error={errors.lastName?.message}
            required
            autoComplete="family-name"
            maxLength={NAME_MAX_LENGTH}
            {...register('lastName')}
          />
        </div>
        <Input
          id="email"
          label="Correo electrónico"
          type="email"
          placeholder="auditor@universidad.edu"
          error={errors.email?.message}
          required
          autoComplete="email"
          {...register('email')}
        />
        <PasswordInput
          id="password"
          label="Contraseña"
          placeholder="Contraseña del auditor"
          helper={
            <ul className="list-inside list-disc space-y-0.5">
              {PASSWORD_RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          }
          error={errors.password?.message}
          required
          autoComplete="new-password"
          {...register('password')}
        />
        <PasswordInput
          id="confirmPassword"
          label="Confirmar contraseña"
          placeholder="Repite la contraseña del auditor"
          error={errors.confirmPassword?.message}
          required
          autoComplete="new-password"
          {...register('confirmPassword')}
        />

        {errors.root?.serverError?.message && (
          <Alert variant="error">{errors.root.serverError.message}</Alert>
        )}
      </form>
    </Modal>
  )
}

export type { AuditorFormModalProps }
