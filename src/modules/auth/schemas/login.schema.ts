import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

export const electorLoginSchema = loginSchema

export const managementLoginSchema = loginSchema

export type LoginFormData = z.infer<typeof loginSchema>
