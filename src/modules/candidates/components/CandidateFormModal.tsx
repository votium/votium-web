import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { FieldErrors, FieldValues, Path } from 'react-hook-form'
import { Alert, Button, Input, Modal, notify } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import { mapApiValidationErrors } from '@/shared/utils/map-validation-errors'
import {
  candidateFormSchema,
  IDENTIFICATION_NUMBER_MAX_LENGTH,
  PHONE_LENGTH,
} from '../schemas'
import type { CandidateCompanionFormData, CandidateFormData } from '../schemas'
import { createCandidate, updateCandidate } from '../services'
import type {
  Candidate,
  CandidateFormMode,
  CreateCandidatePayload,
  UpdateCandidatePayload,
} from '../types'

interface FieldRef {
  path: Path<CandidateFormData>
  id: string
}

const CANDIDATE_CREATE_FIELDS: readonly FieldRef[] = [
  { path: 'firstName', id: 'firstName' },
  { path: 'lastName', id: 'lastName' },
  { path: 'studentCode', id: 'studentCode' },
  { path: 'programCode', id: 'programCode' },
  { path: 'identificationNumber', id: 'identificationNumber' },
  { path: 'email', id: 'email' },
  { path: 'phone', id: 'phone' },
]

const CANDIDATE_EDIT_FIELDS: readonly FieldRef[] = [
  { path: 'firstName', id: 'firstName' },
  { path: 'lastName', id: 'lastName' },
  { path: 'programCode', id: 'programCode' },
  { path: 'identificationNumber', id: 'identificationNumber' },
  { path: 'email', id: 'email' },
  { path: 'phone', id: 'phone' },
]

const COMPANION_FIELDS: readonly FieldRef[] = [
  { path: 'companion.firstName', id: 'companionFirstName' },
  { path: 'companion.lastName', id: 'companionLastName' },
  { path: 'companion.studentCode', id: 'companionStudentCode' },
  { path: 'companion.programCode', id: 'companionProgramCode' },
  { path: 'companion.identification', id: 'companionIdentification' },
]

const COMPANION_SERVER_FIELD_MAP: Partial<
  Record<string, Path<CandidateFormData>>
> = {
  companionFirstName: 'companion.firstName',
  companionLastName: 'companion.lastName',
  companionStudentCode: 'companion.studentCode',
  companionProgramCode: 'companion.programCode',
  companionIdentification: 'companion.identification',
}

function flattenCompanion(
  companion: CandidateCompanionFormData,
): Pick<
  CreateCandidatePayload,
  | 'companionFirstName'
  | 'companionLastName'
  | 'companionStudentCode'
  | 'companionProgramCode'
  | 'companionIdentification'
> {
  return {
    companionFirstName: companion.firstName,
    companionLastName: companion.lastName,
    companionStudentCode: companion.studentCode,
    companionProgramCode: companion.programCode,
    companionIdentification: companion.identification,
  }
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

interface CandidateFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: CandidateFormMode
  candidate?: Candidate
  onSuccess: () => void
}

export function CandidateFormModal({
  open,
  onOpenChange,
  mode,
  candidate,
  onSuccess,
}: CandidateFormModalProps) {
  const isCreate = mode === 'create'
  const studentCodeDisabled = !isCreate
  const formFields: readonly FieldRef[] = isCreate
    ? [...CANDIDATE_CREATE_FIELDS, ...COMPANION_FIELDS]
    : [...CANDIDATE_EDIT_FIELDS, ...COMPANION_FIELDS]

  const defaultValues = useMemo<CandidateFormData>(
    () =>
      candidate
        ? {
            firstName: candidate.firstName,
            lastName: candidate.lastName,
            studentCode: candidate.studentCode,
            programCode: candidate.programCode,
            identificationNumber: candidate.identificationNumber,
            email: candidate.email,
            phone: candidate.phone,
            companion: {
              firstName: candidate.companionFirstName,
              lastName: candidate.companionLastName,
              studentCode: candidate.companionStudentCode,
              programCode: candidate.companionProgramCode,
              identification: candidate.companionIdentification,
            },
          }
        : {
            firstName: '',
            lastName: '',
            studentCode: '',
            programCode: '',
            identificationNumber: '',
            email: '',
            phone: '',
            companion: {
              firstName: '',
              lastName: '',
              studentCode: '',
              programCode: '',
              identification: '',
            },
          },
    [candidate],
  )

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CandidateFormData>({
    resolver: zodResolver(candidateFormSchema(mode)),
    defaultValues,
  })

  const { run, isLoading } = useAsyncAction(
    async (data: CandidateFormData) => {
      const companion = flattenCompanion(data.companion)
      if (isCreate) {
        const payload: CreateCandidatePayload = {
          firstName: data.firstName,
          lastName: data.lastName,
          studentCode: data.studentCode ?? '',
          programCode: data.programCode,
          identificationNumber: data.identificationNumber,
          email: data.email,
          phone: data.phone,
          ...companion,
        }
        await createCandidate(payload)
        return
      }
      if (!candidate) return
      const payload: UpdateCandidatePayload = {
        firstName: data.firstName,
        lastName: data.lastName,
        programCode: data.programCode,
        identificationNumber: data.identificationNumber,
        email: data.email,
        phone: data.phone,
        ...companion,
      }
      await updateCandidate(candidate.id, payload)
    },
    {
      onSuccess: () => {
        onOpenChange(false)
        notify.success(
          isCreate
            ? 'Candidato creado correctamente'
            : 'Candidato actualizado correctamente',
        )
        onSuccess()
      },
      onError: (err) => {
        applyServerErrors(
          err,
          setError,
          formFields.map((field) => field.path),
          COMPANION_SERVER_FIELD_MAP,
        )
        if (err.status === 409 && !mapApiValidationErrors(err).fields.email) {
          setError('root.serverError', {
            type: 'server',
            message: ERROR_MESSAGES.candidateEmailAlreadyRegistered,
          })
        }
      },
    },
  )

  const handleSubmitForm = handleSubmit(
    (data) => void run(data),
    (validationErrors) => {
      const firstField = formFields.find((field) =>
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
      title={isCreate ? 'Crear candidato' : 'Editar candidato'}
      description={
        isCreate
          ? 'Registra un nuevo candidato en el sistema.'
          : 'Actualiza la información del candidato.'
      }
      size="xl"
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
            form="candidate-form"
            isLoading={isLoading}
            loadingText={isCreate ? 'Creando…' : 'Guardando…'}
          >
            {isCreate ? 'Crear candidato' : 'Guardar cambios'}
          </Button>
        </>
      }
    >
      <form
        id="candidate-form"
        className="space-y-4"
        noValidate
        onSubmit={handleSubmitForm}
      >
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-neutral-900">
            Candidato
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="firstName"
              label="Nombres"
              placeholder="Nombres del candidato"
              error={errors.firstName?.message}
              required
              autoComplete="given-name"
              {...register('firstName')}
            />
            <Input
              id="lastName"
              label="Apellidos"
              placeholder="Apellidos del candidato"
              error={errors.lastName?.message}
              required
              autoComplete="family-name"
              {...register('lastName')}
            />
            <Input
              id="studentCode"
              label="Código de estudiante"
              placeholder="9 dígitos"
              error={errors.studentCode?.message}
              required={isCreate}
              disabled={studentCodeDisabled}
              inputMode="numeric"
              maxLength={9}
              {...register('studentCode', { disabled: studentCodeDisabled })}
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
              id="identificationNumber"
              label="Número de identificación"
              placeholder="Solo números"
              error={errors.identificationNumber?.message}
              required
              inputMode="numeric"
              maxLength={IDENTIFICATION_NUMBER_MAX_LENGTH}
              {...register('identificationNumber')}
            />
          </div>
        </fieldset>

        <div aria-hidden="true" className="border-t border-neutral-200" />

        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-neutral-900">
            Contacto
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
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
            <Input
              id="phone"
              label="Teléfono"
              placeholder="3001234567"
              error={errors.phone?.message}
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={PHONE_LENGTH}
              {...register('phone')}
            />
          </div>
        </fieldset>

        <div aria-hidden="true" className="border-t border-neutral-200" />

        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-neutral-900">
            Acompañante
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="companionFirstName"
              label="Nombres del acompañante"
              placeholder="Nombres del acompañante"
              error={errors.companion?.firstName?.message}
              required
              autoComplete="given-name"
              {...register('companion.firstName')}
            />
            <Input
              id="companionLastName"
              label="Apellidos del acompañante"
              placeholder="Apellidos del acompañante"
              error={errors.companion?.lastName?.message}
              required
              autoComplete="family-name"
              {...register('companion.lastName')}
            />
            <Input
              id="companionStudentCode"
              label="Código de estudiante del acompañante"
              placeholder="9 dígitos"
              error={errors.companion?.studentCode?.message}
              required
              inputMode="numeric"
              maxLength={9}
              {...register('companion.studentCode')}
            />
            <Input
              id="companionProgramCode"
              label="Código de programa del acompañante"
              placeholder="4 dígitos"
              error={errors.companion?.programCode?.message}
              required
              inputMode="numeric"
              maxLength={4}
              {...register('companion.programCode')}
            />
            <Input
              id="companionIdentification"
              label="Número de identificación del acompañante"
              placeholder="Solo números"
              error={errors.companion?.identification?.message}
              required
              inputMode="numeric"
              maxLength={IDENTIFICATION_NUMBER_MAX_LENGTH}
              {...register('companion.identification')}
            />
          </div>
        </fieldset>

        {errors.root?.serverError?.message && (
          <Alert variant="error">{errors.root.serverError.message}</Alert>
        )}
      </form>
    </Modal>
  )
}

export type { CandidateFormModalProps }
