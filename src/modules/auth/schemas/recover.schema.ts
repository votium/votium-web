import { z } from 'zod'

export const recoverSchema = z.object({
  email: z
    .string()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
})

export type RecoverFormData = z.infer<typeof recoverSchema>
