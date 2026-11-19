import { z } from 'zod'

const requiredText = z.string().trim().min(1)

export const certificateSchema = z.object({
  electionName: requiredText,
  votingDate: requiredText.refine(
    (value) => !Number.isNaN(new Date(value).getTime()),
  ),
  voterName: requiredText,
  voterCode: requiredText,
  verificationCode: requiredText,
})

export type CertificateSchemaData = z.infer<typeof certificateSchema>
