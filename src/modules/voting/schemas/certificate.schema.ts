import { z } from 'zod'

const requiredText = z.string().trim().min(1)

const isoDate = requiredText.refine(
  (value) => !Number.isNaN(new Date(value).getTime()),
)

const pageNumber = z.number().int().nonnegative()

export const certificateSchema = z.object({
  electionName: requiredText,
  votingDate: isoDate,
  voterName: requiredText,
  voterCode: requiredText,
  verificationCode: requiredText,
})

export type CertificateSchemaData = z.infer<typeof certificateSchema>

export const myCertificateItemSchema = z.object({
  electionId: z.uuid(),
  electionName: requiredText,
  votingDate: isoDate,
  status: z.enum(['AVAILABLE', 'PROCESSING']),
  verificationCode: requiredText.nullable(),
  issuedAt: isoDate.nullable(),
})

export const myCertificatesResponseSchema = z.object({
  data: z.array(myCertificateItemSchema),
  meta: z.object({
    page: pageNumber,
    limit: pageNumber,
    total: pageNumber,
    totalPages: pageNumber,
  }),
})
