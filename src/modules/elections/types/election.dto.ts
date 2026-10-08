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

/**
 * Respuesta plana de `GET /api/v1/elections/{id}`. Solo se tipan los campos
 * que consume el Paso 1 del wizard: `statusHistory`, `candidacies` y
 * `registeredVoters` pertenecen a los pasos 2 y 3.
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
}
