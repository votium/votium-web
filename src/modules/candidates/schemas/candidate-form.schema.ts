import { z } from 'zod'
import type { CandidateFormMode } from '../types'

export const NAME_MAX_LENGTH = 100 as const

export const IDENTIFICATION_NUMBER_MAX_LENGTH = 30 as const

export const PHONE_LENGTH = 10 as const

export function codeField(regex: RegExp, message: string): z.ZodString {
  return z.string().regex(regex, message)
}

const candidateBaseFields = {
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
  programCode: codeField(
    /^\d{4}$/,
    'El código de programa debe tener exactamente 4 dígitos (solo números)',
  ),
  identificationNumber: z
    .string()
    .regex(
      /^\d+$/,
      'El número de identificación solo debe contener dígitos (sin letras ni puntos)',
    )
    .max(
      IDENTIFICATION_NUMBER_MAX_LENGTH,
      `El número de identificación no puede superar los ${IDENTIFICATION_NUMBER_MAX_LENGTH} caracteres`,
    ),
  email: z
    .string()
    .trim()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
  phone: z
    .string()
    .trim()
    .min(1, 'El teléfono es obligatorio')
    .regex(
      /^3\d{9}$/,
      `El teléfono debe tener ${PHONE_LENGTH} dígitos y empezar en 3 (celular)`,
    ),
}

const companionFields = {
  firstName: z
    .string()
    .trim()
    .min(1, 'El nombre del acompañante es obligatorio')
    .max(
      NAME_MAX_LENGTH,
      `El nombre del acompañante no puede superar los ${NAME_MAX_LENGTH} caracteres`,
    ),
  lastName: z
    .string()
    .trim()
    .min(1, 'El apellido del acompañante es obligatorio')
    .max(
      NAME_MAX_LENGTH,
      `El apellido del acompañante no puede superar los ${NAME_MAX_LENGTH} caracteres`,
    ),
  studentCode: codeField(
    /^\d{9}$/,
    'El código de estudiante del acompañante debe tener exactamente 9 dígitos (solo números)',
  ),
  programCode: codeField(
    /^\d{4}$/,
    'El código de programa del acompañante debe tener exactamente 4 dígitos (solo números)',
  ),
  identification: z
    .string()
    .regex(
      /^\d+$/,
      'El número de identificación del acompañante solo debe contener dígitos (sin letras ni puntos)',
    )
    .max(
      IDENTIFICATION_NUMBER_MAX_LENGTH,
      `El número de identificación del acompañante no puede superar los ${IDENTIFICATION_NUMBER_MAX_LENGTH} caracteres`,
    ),
}

export const createCandidateSchema = z.object({
  ...candidateBaseFields,
  studentCode: codeField(
    /^\d{9}$/,
    'El código de estudiante debe tener exactamente 9 dígitos (solo números)',
  ),
  companion: z.object(companionFields),
})

export const updateCandidateSchema = z.object({
  ...candidateBaseFields,
  studentCode: z.string().optional(),
  companion: z.object(companionFields),
})

export interface CandidateCompanionFormData {
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identification: string
}

export interface CandidateFormData {
  firstName: string
  lastName: string
  studentCode?: string
  programCode: string
  identificationNumber: string
  email: string
  phone: string
  companion: CandidateCompanionFormData
}

export type CreateCandidateFormData = z.infer<typeof createCandidateSchema>

export type UpdateCandidateFormData = z.infer<typeof updateCandidateSchema>

export function candidateFormSchema(
  mode: CandidateFormMode,
): z.ZodType<CandidateFormData, CandidateFormData> {
  if (mode === 'create') return createCandidateSchema
  return updateCandidateSchema
}
