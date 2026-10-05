export type CandidateStatus = 'ACTIVE' | 'INACTIVE'

export type CandidateFormMode = 'create' | 'edit'

export interface Candidate {
  id: string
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
  status: CandidateStatus
  createdAt: Date
}

export interface CandidateElection {
  id: string
  name: string
  status: string
}

export interface CandidateDetail extends Candidate {
  elections: CandidateElection[]
  isCurrentlyActive: boolean
}

export interface CandidateFilters {
  studentCode: string
  programCode: string
  status: CandidateStatus | ''
}

export interface CandidateQueryParams {
  studentCode?: string
  programCode?: string
  status?: CandidateStatus
  page: number
  limit: number
}
