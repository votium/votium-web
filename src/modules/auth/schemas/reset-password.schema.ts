import { z } from 'zod'
import { PASSWORD_RECOVERY_CODE_LENGTH } from '@/shared/config/constants'

export const recoveryCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d{${PASSWORD_RECOVERY_CODE_LENGTH}}$`),
      `Ingresa el código de ${PASSWORD_RECOVERY_CODE_LENGTH} dígitos de tu correo`,
    ),
})

export type RecoveryCodeFormData = z.infer<typeof recoveryCodeSchema>

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .regex(/[a-z]/, 'La contraseña debe incluir una letra minúscula')
      .regex(/[A-Z]/, 'La contraseña debe incluir una letra mayúscula')
      .regex(/[0-9]/, 'La contraseña debe incluir al menos un número')
      .regex(
        /[^A-Za-z0-9\s]/,
        'La contraseña debe incluir al menos un carácter especial',
      ),
    confirmPassword: z.string().min(1, 'Debes confirmar la contraseña'),
  })
  .superRefine((data, ctx) => {
    if (data.confirmPassword !== data.newPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Las contraseñas no coinciden',
      })
    }
  })

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
