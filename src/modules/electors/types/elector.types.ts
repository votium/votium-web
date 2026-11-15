export type ElectorStatus = 'ACTIVE' | 'INACTIVE'

export interface Elector {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  email: string
  identification?: string
  status: ElectorStatus
  createdAt: Date
}

export interface ElectorElection {
  id: string
  name: string
  status: string
  isEligible: boolean
  hasVoted: boolean
}

export interface ElectorDetail extends Elector {
  identification: string
  updatedAt: Date
  elections: ElectorElection[]
}

export interface ElectorFilters {
  name: string
  studentCode: string
  programCode: string
  status: ElectorStatus | ''
}

export interface ElectorImportRowError {
  row: number
  field?: string
  message: string
}

export interface ElectorImportSummary {
  message: string
  processed: number
  created: number
  failed: number
  errors?: ElectorImportRowError[]
  failedRowsUrl?: string
}
