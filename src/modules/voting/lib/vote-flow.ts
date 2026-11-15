// lib/vote-flow.ts
import { ballot, sign, cast } from '../services/voting.service'
import { ApiError } from './errors'
import { rand, sleep } from './encoding'
import {
  blindMessage,
  finalizeSignature,
  importPublicKey,
  newNullifier,
  voteMessage,
} from './blind-rsa'
import { clearSession, loadSession, saveSession } from './vote-storage'
import { queueReport, scheduleReports } from './report-scheduler'
import type { VoteSession } from '../types/voting.types'

const voteApi = { ballot, cast, sign } // cast se importa de services/voting.service.ts, pero para testear el flujo se puede reemplazar por sign

export type VoteStep = 'PREPARING' | 'SIGNING' | 'WAITING' | 'CASTING' | 'DONE'

interface Params {
  userId: string
  electionId: string
  candidateId: string
  onStep: (s: VoteStep) => void
}

const WAIT_MIN = 20_000
const WAIT_MAX = 90_000
const MAX_ATTEMPTS = 5

export async function runVote({
  userId,
  electionId,
  candidateId,
  onStep,
}: Params): Promise<{ txId: string }> {
  const ballot = await voteApi.ballot(electionId)
  if (ballot.status !== 'ACTIVE') throw new ApiError(409, 'ELECTION_NOT_ACTIVE')
  const pub = await importPublicKey(ballot.signingPublicKey)

  // 1. Preparar. Se guarda ANTES de pedir la firma, para poder reintentar con el mismo mensaje cegado
  // fv2NHWRs2j9n+8jSzkjLXl+/Dc46iP1pHlta5UC1SsVA0gddDw0iJqszfzWtDdObckR7bKradjZlCdbXK4FgZ7zdjxrVJJFll3w/SpAY9dcWW2Z2Myd8FGed5Nm0+vI4OSFdNfIhADbuAcI885qDYO81XEz3YNvvCelnl4KRWusGx8vn4wOdPKy6QkAvMD8HH43q7+TEHUV/SIgGjIEJVEHnQEE2ffUwE3lyYe+5I9SZtKlrIQSTKW/PZ9XNH+U1QkV5VsIGZ72R2vqMzCx6lfnANy0T99LB0yKlJd/whvy/HyVKauDlaaDkJD45/+QcOaIXZ8UCw7hNIMvRwzLgGA==
  onStep('PREPARING')
  let s: VoteSession | null = loadSession(userId, electionId)
  console.log(voteMessage(electionId, s?.nullifier || ''))
  if (!s) {
    const nullifier = newNullifier()
    const { blindedMessage, inv } = await blindMessage(
      pub,
      voteMessage(electionId, nullifier),
    )

    s = { nullifier, blindedMessage, inv }
    saveSession(userId, electionId, s)
  }
  const msg = voteMessage(electionId, s.nullifier)

  // 2. Firma. Repetir la misma petición devuelve la misma firma
  if (!s.signature) {
    onStep('SIGNING')
    if (!s.blindSignature) {
      s.blindSignature = (
        await voteApi.sign(electionId, s.blindedMessage)
      ).blindSignature
      saveSession(userId, electionId, s)
    }
    const finaleSignature = await finalizeSignature(
      pub,
      msg,
      s.blindSignature,
      s.inv,
    )
    console.log('finaleSignature:', finaleSignature)
    s.signature = finaleSignature
    s.castAfter = Date.now() + rand(WAIT_MIN, WAIT_MAX)
    saveSession(userId, electionId, s)
  }

  // 3. Espera aleatoria entre la petición con JWT y la anónima
  onStep('WAITING')
  const remaining = (s.castAfter ?? 0) - Date.now()
  if (remaining > 0) await sleep(remaining)

  // 4. Voto anónimo. Se reintenta el MISMO payload (mismo nullifier)
  onStep('CASTING')
  let txId: string | null = null
  for (let attempt = 0; attempt < MAX_ATTEMPTS && txId === null; attempt++) {
    try {
      const r = await voteApi.cast(electionId, {
        candidateId,
        nullifier: s.nullifier,
        signature: s.signature ?? '',
      })
      txId = r.txId
    } catch (e) {
      if (e instanceof ApiError && e.code === 'NULLIFIER_USED') {
        txId = ''
        break
      } // ya estaba aplicado
      const retryable = !(e instanceof ApiError) || e.status >= 500 // red caída o 5xx
      if (!retryable) throw e
      await sleep(2 ** attempt * 2000)
    }
  }
  if (txId === null) throw new Error('VOTE_UNCONFIRMED') // la sesión se conserva para reintentar

  // 5. Éxito: borrar la credencial y programar el "ya voté"
  clearSession(userId, electionId)
  queueReport(userId, electionId)
  scheduleReports(userId)
  onStep('DONE')
  return { txId }
}
