import { z } from 'zod'

export const NAME_MAX_LENGTH = 100 as const

export const IDENTIFICATION_MAX_LENGTH = 30 as const

export function codeField(regex: RegExp, message: string): z.ZodString {
  return z.string().regex(regex, message)
}

export const updateElectorSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(
      NAME_MAX_LENGTH,
      `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres`,
    ),
  lastName: z
    .string()
    .trim()
    .min(1, 'El apellido es obligatorio')
    .max(
      NAME_MAX_LENGTH,
      `El apellido no puede superar los ${NAME_MAX_LENGTH} caracteres`,
    ),
  identification: z
    .string()
    .regex(
      /^\d+$/,
      'El número de identificación solo debe contener dígitos (sin letras ni puntos)',
    )
    .max(
      IDENTIFICATION_MAX_LENGTH,
      `El número de identificación no puede superar los ${IDENTIFICATION_MAX_LENGTH} caracteres`,
    ),
  studentCode: codeField(
    /^\d{9}$/,
    'El código de estudiante debe tener exactamente 9 dígitos (solo números)',
  ).optional(),
  programCode: codeField(
    /^\d{4}$/,
    'El código de programa debe tener exactamente 4 dígitos (solo números)',
  ),
  email: z
    .string()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
})

export type UpdateElectorFormData = z.infer<typeof updateElectorSchema>
