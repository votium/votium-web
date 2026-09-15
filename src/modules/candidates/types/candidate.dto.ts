import type { CandidateStatus } from './candidate.types'

export interface CandidateDTO {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
  status: CandidateStatus
  createdAt: string
}

export interface CreateCandidatePayload {
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
}

export interface UpdateCandidatePayload {
  firstName: string
  lastName: string
  programCode: string
  identificationNumber: string
}
