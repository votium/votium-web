import { z } from 'zod'

export const recoverSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
})

export type RecoverFormData = z.infer<typeof recoverSchema>
