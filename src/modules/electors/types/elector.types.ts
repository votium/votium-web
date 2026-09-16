export type ElectorStatus = 'ACTIVE' | 'INACTIVE'

export interface Elector {
  id: string
  firstName: string
  lastName: string
  studentCode: string
  programCode: string
  email: string
  status: ElectorStatus
  createdAt: Date
}

export interface ElectorFilters {
  name: string
  studentCode: string
  programCode: string
  status: ElectorStatus | ''
}
