import type { VoteStep } from '../lib/vote-flow'

export type ActiveVoteStep = Exclude<VoteStep, 'DONE'>

export const VOTE_STEP_TEXT: Record<ActiveVoteStep, string> = {
  PREPARING: 'Preparando solicitud de votación…',
  SIGNING: 'Verificando la solicitud…',
  WAITING: 'Protegiendo tu anonimato… no cierres esta ventana.',
  CASTING: 'Procesando el registro de tu voto…',
}
