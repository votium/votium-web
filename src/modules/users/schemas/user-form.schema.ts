import { z } from 'zod'

export const NAME_MAX_LENGTH = 100 as const

export const PASSWORD_MIN_LENGTH = 8 as const

export const PASSWORD_RULES = [
  `Al menos ${PASSWORD_MIN_LENGTH} caracteres`,
  'Al menos una letra mayúscula',
  'Al menos un número',
  'Al menos un carácter especial',
] as const

const UPPERCASE_PATTERN = /[A-ZÁÉÍÓÚÑÜ]/
const NUMBER_PATTERN = /[0-9]/
const SPECIAL_CHARACTER_PATTERN = /[^A-Za-z0-9ÁÉÍÓÚÑÜáéíóúñü\s]/

export const createUserSchema = z
  .object({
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
    email: z
      .string()
      .trim()
      .min(1, 'El correo electrónico es obligatorio')
      .email('Ingresa un correo electrónico válido'),
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
      )
      .regex(
        UPPERCASE_PATTERN,
        'La contraseña debe incluir una letra mayúscula',
      )
      .regex(NUMBER_PATTERN, 'La contraseña debe incluir al menos un número')
      .regex(
        SPECIAL_CHARACTER_PATTERN,
        'La contraseña debe incluir al menos un carácter especial',
      ),
    confirmPassword: z.string().min(1, 'Debes confirmar la contraseña'),
  })
  .superRefine((values, ctx) => {
    if (values.confirmPassword !== values.password) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Las contraseñas no coinciden',
      })
    }
  })

export type CreateUserFormData = z.infer<typeof createUserSchema>
