import type { ElectorStatus } from './elector.types'

export interface ElectorDTO {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  email: string
  status: ElectorStatus
  createdAt: string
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
