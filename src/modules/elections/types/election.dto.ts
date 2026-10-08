export interface ElectionCreatePayloadDTO {
  name: string
  description: string
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  blankVoteEnabled: boolean
}

/** Respuesta plana de `POST /api/v1/elections` (sin envelope `data`). */
export interface ElectionCreatedDTO {
  id: string
}

/** Item de `candidacies` dentro de `GET /api/v1/elections/{id}`. */
export interface CandidacyDTO {
  id: string
  positionNumber: number
  imageUrl: string | null
  createdAt: string
  candidate: {
    id: string
    firstName: string
    lastName: string
  }
}

/**
 * Respuesta plana de `GET /api/v1/elections/{id}`. Solo se tipan los campos
 * que consume el wizard: `statusHistory` y `registeredVoters` pertenecen al
 * Paso 3.
 */
export interface ElectionDetailDTO {
  id: string
  name: string
  description: string
  /** `YYYY-MM-DD` */
  startDate: string
  /** `HH:mm:ss` */
  startTime: string
  /** `YYYY-MM-DD` */
  endDate: string
  /** `HH:mm:ss` */
  endTime: string
  currentStatus: string
  blankVoteEnabled: boolean
  createdAt: string
  candidacies?: CandidacyDTO[]
}

/** Respuesta plana de `POST /api/v1/candidacies` (201). */
export interface CandidacyCreatedDTO {
  id: string
  electionId: string
  candidateId: string
  positionNumber: number
  imageUrl: string | null
  createdAt: string
}
