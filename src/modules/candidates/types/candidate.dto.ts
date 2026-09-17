import type { CandidateStatus } from './candidate.types'

export interface CandidateDTO {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
  companionFirstName: string
  companionLastName: string
  companionStudentCode: string
  companionProgramCode: string
  companionIdentification: string
  status: CandidateStatus
  createdAt: string
}

export interface CreateCandidatePayload {
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
  companionFirstName: string
  companionLastName: string
  companionStudentCode: string
  companionProgramCode: string
  companionIdentification: string
}

export interface UpdateCandidatePayload {
  firstName: string
  lastName: string
  programCode: string
  identificationNumber: string
  companionFirstName: string
  companionLastName: string
  companionStudentCode: string
  companionProgramCode: string
  companionIdentification: string
}
