import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const voterLoginSchema = loginSchema

export const managementLoginSchema = loginSchema

export type LoginFormData = z.infer<typeof loginSchema>
