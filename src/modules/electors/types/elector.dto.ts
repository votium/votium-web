import type { ElectorStatus } from './elector.types'

export interface ElectorDTO {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  email: string
  identification?: string | null
  status: ElectorStatus
  createdAt: string
}

export interface ElectorElectionDTO {
  id: string
  name: string
  status: string
  isEligible: boolean
  hasVoted: boolean
}

export interface ElectorDetailDTO extends ElectorDTO {
  identification: string | null
  isActive: boolean
  updatedAt: string
  elections: ElectorElectionDTO[]
}

export interface ElectorsMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ElectorsListResponse {
  data: ElectorDTO[]
  meta: ElectorsMeta
}

export interface ElectorQueryParams {
  name?: string
  studentCode?: string
  programCode?: string
  status?: ElectorStatus
  page: number
  limit: number
}

export interface UpdateElectorPayload {
  firstName: string
  lastName: string
  identification: string
  studentCode: string
  programCode: string
  email: string
}

export interface ElectorImportRowErrorDTO {
  row: number
  field?: string
  message: string
}

export interface ElectorImportResponse {
  message: string
  processed: number
  created: number
  failed: number
  errors?: ElectorImportRowErrorDTO[]
  failedRowsUrl?: string
}
