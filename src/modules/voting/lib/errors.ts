// lib/errors.ts
export class ApiError extends Error {
  code: string
  status: number

  constructor(status: number, code: string, message?: string) {
    super(message ?? code)
    this.code = code
    this.status = status
  }
}

const MESSAGES: Record<string, string> = {
  NOT_IN_ROLL: 'No estás habilitado para esta elección.',
  SIGNATURE_ALREADY_ISSUED:
    'Ya se emitió tu papeleta. Si no pudiste votar, contacta al administrador.',
  TOKEN_ACTIVE:
    'Tienes una solicitud en curso. Intenta de nuevo en unos minutos.',
  ALREADY_VOTED: 'Ya votaste en esta elección.',
  FABRIC_OUTCOME_UNKNOWN:
    'No pudimos confirmar la operación. Intenta de nuevo en 5 minutos.',
  FABRIC_UNAVAILABLE: 'El servicio no está disponible. Intenta más tarde.',
  INVALID_SIGNATURE: 'Tu papeleta no es válida. Contacta al administrador.',
  NULLIFIER_USED: 'Tu voto ya estaba registrado.',
  ELECTION_NOT_ACTIVE: 'La elección no está abierta.',
  INVALID_BLINDED_MESSAGE: 'No se pudo preparar tu papeleta. Intenta de nuevo.',
  VOTE_UNCONFIRMED:
    'No pudimos confirmar tu voto. Pulsa de nuevo para reintentar.',
}

export function errorMessage(e: unknown): string {
  const code = e instanceof ApiError ? e.code : (e as Error)?.message
  return MESSAGES[code] ?? 'Ocurrió un error inesperado. Intenta de nuevo.'
}
