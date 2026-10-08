export type ElectionStatusKey =
  'PENDING' | 'CREATED' | 'ACTIVE' | 'CLOSED' | 'PUBLISHED'

export type ElectionStepId = 'basic-info' | 'candidacies' | 'electoral-roll'

export interface ElectionBasicInfo {
  name: string
  description: string
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm` */
  endTime: string
  blankVoteEnabled: boolean
}

/** Candidatura persistida: asocia un candidato con una elección. */
export interface ElectionCandidacy {
  id: string
  candidateId: string
  positionNumber: number
  imageUrl: string | null
  createdAt: Date
}

/** Elección incompleta (`PENDING`): solo se modela lo que usa el wizard. */
export interface ElectionDraft {
  id: string
  currentStatus: ElectionStatusKey
  basicInfo: ElectionBasicInfo
  candidacies: ElectionCandidacy[]
  createdAt: Date
}

/** Borrador del wizard conservado en `sessionStorage` durante la sesión. */
export interface ElectionWizardDraft {
  electionId: string | null
  currentStep: number
  values: ElectionBasicInfo
}

export interface ElectionWizardStep {
  id: ElectionStepId
  title: string
  description: string
}
