import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Alert, Button, Input, Modal, notify } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import {
  candidateFormSchema,
  IDENTIFICATION_NUMBER_MAX_LENGTH,
} from '../schemas'
import type { CandidateFormData } from '../schemas'
import { createCandidate, updateCandidate } from '../services'
import type {
  Candidate,
  CandidateFormMode,
  CreateCandidatePayload,
} from '../types'

const CREATE_FIELDS = [
  'firstName',
  'lastName',
  'studentCode',
  'programCode',
  'identificationNumber',
] as const

const EDIT_FIELDS = [
  'firstName',
  'lastName',
  'programCode',
  'identificationNumber',
] as const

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
  const formFields: readonly (keyof CandidateFormData)[] = isCreate
    ? CREATE_FIELDS
    : EDIT_FIELDS

  const defaultValues = useMemo<CandidateFormData>(
    () =>
      candidate
        ? {
            firstName: candidate.firstName,
            lastName: candidate.lastName,
            studentCode: candidate.studentCode,
            programCode: candidate.programCode,
            identificationNumber: candidate.identificationNumber,
          }
        : {
            firstName: '',
            lastName: '',
            studentCode: '',
            programCode: '',
            identificationNumber: '',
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
      if (isCreate) {
        const payload: CreateCandidatePayload = {
          firstName: data.firstName,
          lastName: data.lastName,
          studentCode: data.studentCode ?? '',
          programCode: data.programCode,
          identificationNumber: data.identificationNumber,
        }
        await createCandidate(payload)
        return
      }
      if (!candidate) return
      await updateCandidate(candidate.id, {
        firstName: data.firstName,
        lastName: data.lastName,
        programCode: data.programCode,
        identificationNumber: data.identificationNumber,
      })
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
        applyServerErrors(err, setError, formFields)
      },
    },
  )

  const handleSubmitForm = handleSubmit(
    (data) => void run(data),
    (validationErrors) => {
      const firstField = formFields.find((field) => validationErrors[field])
      if (firstField) {
        document.getElementById(firstField)?.focus({ preventScroll: true })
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
      size="lg"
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
        {errors.root?.serverError?.message && (
          <Alert variant="error">{errors.root.serverError.message}</Alert>
        )}
      </form>
    </Modal>
  )
}

export type { CandidateFormModalProps }
