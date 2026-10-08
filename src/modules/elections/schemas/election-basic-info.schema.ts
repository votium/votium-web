import { z } from 'zod'

export const ELECTION_NAME_MAX_LENGTH = 150

export const ELECTION_DESCRIPTION_MAX_LENGTH = 500

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** `${date} ${time}` → `Date` en hora local; `null` si el formato no es válido. */
function toLocalDate(date: string, time: string): Date | null {
  if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(time)) return null
  const parsed = new Date(`${date}T${time}:00`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export const basicInfoSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre es obligatorio')
      .max(
        ELECTION_NAME_MAX_LENGTH,
        `El nombre no puede superar los ${ELECTION_NAME_MAX_LENGTH} caracteres`,
      ),
    description: z
      .string()
      .trim()
      .min(1, 'La descripción es obligatoria')
      .max(
        ELECTION_DESCRIPTION_MAX_LENGTH,
        `La descripción no puede superar los ${ELECTION_DESCRIPTION_MAX_LENGTH} caracteres`,
      ),
    startDate: z
      .string()
      .min(1, 'Selecciona la fecha de inicio')
      .regex(DATE_PATTERN, 'La fecha de inicio no es válida'),
    startTime: z
      .string()
      .min(1, 'Selecciona la hora de inicio')
      .regex(TIME_PATTERN, 'La hora de inicio no es válida'),
    endDate: z
      .string()
      .min(1, 'Selecciona la fecha de fin')
      .regex(DATE_PATTERN, 'La fecha de fin no es válida'),
    endTime: z
      .string()
      .min(1, 'Selecciona la hora de fin')
      .regex(TIME_PATTERN, 'La hora de fin no es válida'),
    blankVoteEnabled: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const start = toLocalDate(values.startDate, values.startTime)
    const end = toLocalDate(values.endDate, values.endTime)

    if (start && start.getTime() <= Date.now()) {
      ctx.addIssue({
        code: 'custom',
        path: ['startDate'],
        message:
          'La fecha y hora de inicio deben ser posteriores al momento actual',
      })
    }

    if (start && end && end.getTime() <= start.getTime()) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message:
          'La fecha y hora de fin deben ser posteriores al inicio de la elección',
      })
    }
  })

export type ElectionBasicInfoFormData = z.infer<typeof basicInfoSchema>

export const EMPTY_BASIC_INFO: ElectionBasicInfoFormData = {
  name: '',
  description: '',
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
  blankVoteEnabled: true,
}
