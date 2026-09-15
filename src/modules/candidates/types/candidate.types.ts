export type CandidateStatus = 'ACTIVE' | 'INACTIVE'

export type CandidateFormMode = 'create' | 'edit'

export interface Candidate {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  identificationNumber: string
  status: CandidateStatus
  createdAt: Date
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
}
