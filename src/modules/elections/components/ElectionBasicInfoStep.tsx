import { Controller, useFormState, useWatch } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import {
  Alert,
  DateTimeField,
  Input,
  RadioGroup,
  Textarea,
} from '@/shared/components/ui'
import {
  ELECTION_DESCRIPTION_MAX_LENGTH,
  ELECTION_NAME_MAX_LENGTH,
} from '../schemas'
import type { ElectionBasicInfoFormData } from '../schemas'

const BLANK_VOTE_OPTIONS = [
  { value: 'true', label: 'Sí, permitir voto en blanco' },
  { value: 'false', label: 'No, el voto es obligatorio' },
]

function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

interface ElectionBasicInfoStepProps {
  form: UseFormReturn<ElectionBasicInfoFormData>
  disabled?: boolean
}

/** Paso 1 del wizard: información básica de la elección (campos obligatorios). */
export function ElectionBasicInfoStep({
  form,
  disabled = false,
}: ElectionBasicInfoStepProps) {
  const { register, control } = form
  // Los errores no pueden leerse de `form.formState`: el React Compiler
  // memoriza este componente y `form` es un objeto estable, por lo que el hijo
  // no re-renderizaría al cambiar `errors`. `useFormState` se suscribe por su
  // cuenta y vuelve a pintar los campos inválidos.
  const { errors } = useFormState({ control })

  const startDate = useWatch({ control, name: 'startDate' })
  const startTime = useWatch({ control, name: 'startTime' })
  const endDate = useWatch({ control, name: 'endDate' })
  const endTime = useWatch({ control, name: 'endTime' })

  const rootError = errors.root?.serverError?.message

  return (
    <div className="space-y-4">
      {rootError && <Alert variant="error">{rootError}</Alert>}

      <fieldset className="space-y-4" disabled={disabled}>
        <legend className="text-base font-semibold text-neutral-900">
          Información de la elección
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="name"
            label="Nombre de la elección"
            placeholder="Elección de Consejo Estudiantil 2026"
            error={errors.name?.message}
            required
            maxLength={ELECTION_NAME_MAX_LENGTH}
            {...register('name')}
          />
          <Textarea
            id="description"
            label="Descripción"
            placeholder="Describe brevemente de qué se trata la elección"
            error={errors.description?.message}
            required
            rows={4}
            maxLength={ELECTION_DESCRIPTION_MAX_LENGTH}
            containerClassName="sm:col-span-2"
            {...register('description')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <DateTimeField
            id="startDate"
            label="Fecha y hora de inicio"
            helper="Debe ser posterior al momento actual."
            error={errors.startDate?.message ?? errors.startTime?.message}
            required
            dateValue={startDate ?? ''}
            timeValue={startTime ?? ''}
            dateProps={{ min: todayIso(), ...register('startDate') }}
            timeProps={register('startTime')}
          />
          <DateTimeField
            id="endDate"
            label="Fecha y hora de fin"
            helper="Debe ser posterior al inicio de la elección."
            error={errors.endDate?.message ?? errors.endTime?.message}
            required
            dateValue={endDate ?? ''}
            timeValue={endTime ?? ''}
            dateProps={register('endDate')}
            timeProps={register('endTime')}
          />
        </div>

        <Controller
          control={control}
          name="blankVoteEnabled"
          render={({ field }) => (
            <RadioGroup
              name="blankVoteEnabled"
              label="Voto en blanco"
              helper={
                field.value
                  ? 'Los votantes podrán presentar una boleta en blanco.'
                  : 'Los votantes deberán elegir a una persona candidata.'
              }
              error={errors.blankVoteEnabled?.message}
              options={BLANK_VOTE_OPTIONS}
              value={field.value ? 'true' : 'false'}
              onValueChange={(value) => field.onChange(value === 'true')}
            />
          )}
        />
      </fieldset>
    </div>
  )
}

export type { ElectionBasicInfoStepProps }
