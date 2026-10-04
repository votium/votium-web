import type { CandidateStatus } from './candidate.types'

export interface CandidateDTO {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
  email: string | null
  phone: string | null
  companionFirstName: string | null
  companionLastName: string | null
  companionStudentCode: string | null
  companionProgramCode: string | null
  companionIdentification: string | null
  status: CandidateStatus
  createdAt: string
}

export interface CandidatesMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface CandidatesListResponse {
  data: CandidateDTO[]
  meta: CandidatesMeta
}

export interface CandidateElectionDTO {
  id: string
  name: string
  status: string
}

export interface CandidateDetailDTO extends CandidateDTO {
  elections: CandidateElectionDTO[]
  isCurrentlyActive: boolean
}

export interface CreateCandidatePayload {
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
  email: string
  phone: string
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
  email: string
  phone: string
  companionFirstName: string
  companionLastName: string
  companionStudentCode: string
  companionProgramCode: string
  companionIdentification: string
}
