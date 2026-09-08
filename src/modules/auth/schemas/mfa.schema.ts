import { z } from 'zod'
import { MFA_CODE_LENGTH } from '@/shared/config/constants'

export const mfaCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d{${MFA_CODE_LENGTH}}$`),
      `Ingresa el código de ${MFA_CODE_LENGTH} dígitos de tu correo`,
    ),
})

export type MfaCodeFormData = z.infer<typeof mfaCodeSchema>
