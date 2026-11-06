import type { CredentialStore, StoredCredential } from './credential-store'
import { CREDENTIAL_TTL_MS } from './credential-store'

// Ballot state machine. Transitions are plain async functions with injected dependencies, so the
// rules can be tested without a network or a browser.
//
//   idle -> issuing -> credential-ready -> submitting -> receipt
//                                   \-> unknown (network failure or 5xx while submitting)
//   any -> lost (no local credential, or a 404 receipt with no credential to retry)
//   any -> rejected (the server refused the vote with a definitive code)
//
// Invariant: the vote is sent at most once per user action. A network failure never resends it;
// the receipt is checked first.

export type FlowStatus =
  | 'idle'
  | 'issuing'
  | 'credential-ready'
  | 'submitting'
  | 'receipt'
  | 'unknown'
  | 'lost'
  | 'rejected'
  | 'error'

export interface FlowState {
  status: FlowStatus
  electionId: string
  ballotId?: string
  receipt?: string
  // Server error code when the state comes from a failed request.
  errorCode?: string
}

// Values shown by the educational stepper. Never contains the Schnorr secret or the blinding factor.
export interface TraceStep {
  id:
    | 'message'
    | 'blinded'
    | 'signature'
    | 'unblinded'
    | 'commitment'
    | 'proof'
    | 'receipt'
  label: string
  values: Record<string, string>
}

export interface FlowApi {
  getPublicKey(electionId: string): Promise<{ publicKeyPem: string }>
  issueCredential(
    electionId: string,
    y: string,
    blindedMessageHex: string,
  ): Promise<{ blindSignatureHex: string }>
  getCredentialStatus(
    electionId: string,
  ): Promise<{ credentialIssued: boolean }>
  getReceipt(
    electionId: string,
    ballotId: string,
  ): Promise<{ ballotId: string }>
  castVote(
    electionId: string,
    body: {
      candidacyId: string
      ballotId: string
      signatureHex: string
      proof: { y: string; t: string; c: string; s: string }
    },
  ): Promise<{ receipt: string }>
}

export interface FlowCrypto {
  buildMessage(electionId: string, ballotId: string): Uint8Array
  blindBallot(
    publicKeyPem: string,
    message: Uint8Array,
  ): Promise<{
    blindedMessageHex: string
    unblind(sig: string): Promise<string>
  }>
  randomSecretHex(): string
  commitmentOf(secretHex: string): string
  prove(
    secretHex: string,
    t: { electionId: string; ballotId: string; candidacyId: string },
  ): { y: string; t: string; c: string; s: string }
}

export interface FlowDeps {
  api: FlowApi
  crypto: FlowCrypto
  store: CredentialStore
  now(): number
  randomUUID(): string
  trace?(step: TraceStep): void
}

// Error shape produced by the API clients: status is set for HTTP failures, absent for network failures.
interface HttpLikeError {
  status?: number
  code?: string
}
const asHttpError = (e: unknown): HttpLikeError =>
  typeof e === 'object' && e !== null ? (e as HttpLikeError) : {}

const isDefinitiveRejection = (status: number | undefined) =>
  status !== undefined && status >= 400 && status < 500

export async function issue(
  deps: FlowDeps,
  electionId: string,
): Promise<FlowState> {
  const ballotId = deps.randomUUID()
  const secretHex = deps.crypto.randomSecretHex()
  const y = deps.crypto.commitmentOf(secretHex)
  try {
    const key = await deps.api.getPublicKey(electionId)
    const message = deps.crypto.buildMessage(electionId, ballotId)
    deps.trace?.({
      id: 'message',
      label: 'Mensaje M = electionId | ballotId',
      values: { M: new TextDecoder().decode(message) },
    })

    const blinded = await deps.crypto.blindBallot(key.publicKeyPem, message)
    deps.trace?.({
      id: 'blinded',
      label: "Mensaje cegado M' (lo único que sale del navegador)",
      values: { "M'": blinded.blindedMessageHex },
    })

    const { blindSignatureHex } = await deps.api.issueCredential(
      electionId,
      y,
      blinded.blindedMessageHex,
    )
    deps.trace?.({
      id: 'signature',
      label: "Firma cegada S' (del servidor)",
      values: { "S'": blindSignatureHex },
    })

    const signatureHex = await blinded.unblind(blindSignatureHex)
    deps.trace?.({
      id: 'unblinded',
      label: 'Firma descegada S (válida sobre M)',
      values: { S: signatureHex },
    })
    deps.trace?.({
      id: 'commitment',
      label: 'Compromiso público y = x·G (x nunca sale)',
      values: { y },
    })

    deps.store.save(electionId, {
      ballotId,
      signatureHex,
      secretHex,
      expiresAt: deps.now() + CREDENTIAL_TTL_MS,
    })
    return { status: 'credential-ready', electionId, ballotId }
  } catch (e) {
    const err = asHttpError(e)
    // The server already issued a credential to this elector, but the local copy is gone (for
    // example after the sessionStorage expired). The vote cannot be recovered from here.
    if (err.code === 'BALLOT_CREDENTIAL_ALREADY_ISSUED')
      return { status: 'lost', electionId }
    return { status: 'error', electionId, errorCode: err.code }
  }
}

// Submits the vote once. Returns the state to show; never retries automatically.
export async function submit(
  deps: FlowDeps,
  electionId: string,
  candidacyId: string,
): Promise<FlowState> {
  const credential = deps.store.load(electionId, deps.now())
  if (!credential) return { status: 'lost', electionId }

  const proof = deps.crypto.prove(credential.secretHex, {
    electionId,
    ballotId: credential.ballotId,
    candidacyId,
  })
  deps.trace?.({
    id: 'proof',
    label: 'Prueba Schnorr (t, c, s) sin revelar x',
    values: { t: proof.t, c: proof.c, s: proof.s },
  })

  try {
    const { receipt } = await deps.api.castVote(electionId, {
      candidacyId,
      ballotId: credential.ballotId,
      signatureHex: credential.signatureHex,
      proof,
    })
    deps.store.clear(electionId)
    deps.trace?.({
      id: 'receipt',
      label: 'Recibo del servidor',
      values: { ballotId: receipt },
    })
    return {
      status: 'receipt',
      electionId,
      ballotId: credential.ballotId,
      receipt,
    }
  } catch (e) {
    const err = asHttpError(e)
    if (err.code === 'BALLOT_ALREADY_USED') {
      // Either this very vote arrived earlier (a previous attempt succeeded) or the ballot was used by
      // someone else. The receipt tells them apart: the caller never sees the candidacy.
      return resolveReceipt(deps, electionId, credential)
    }
    if (isDefinitiveRejection(err.status)) {
      return {
        status: 'rejected',
        electionId,
        ballotId: credential.ballotId,
        errorCode: err.code,
      }
    }
    // Network failure, timeout or 5xx: the outcome is unknown. Check the receipt; never resend blindly.
    return resolveReceipt(deps, electionId, credential, {
      unknownOnError: true,
    })
  }
}

// Shared by the unknown-outcome path and by BALLOT_ALREADY_USED.
async function resolveReceipt(
  deps: FlowDeps,
  electionId: string,
  credential: StoredCredential,
  opts: { unknownOnError?: boolean } = {},
): Promise<FlowState> {
  try {
    const receipt = await deps.api.getReceipt(electionId, credential.ballotId)
    deps.store.clear(electionId)
    return {
      status: 'receipt',
      electionId,
      ballotId: receipt.ballotId,
      receipt: receipt.ballotId,
    }
  } catch (e) {
    const err = asHttpError(e)
    if (err.status === 404) {
      // Not registered and the credential is still valid: the user may press "reintentar" once more.
      return {
        status: 'credential-ready',
        electionId,
        ballotId: credential.ballotId,
      }
    }
    if (opts.unknownOnError)
      return { status: 'unknown', electionId, ballotId: credential.ballotId }
    return {
      status: 'error',
      electionId,
      ballotId: credential.ballotId,
      errorCode: err.code,
    }
  }
}

// Decides the state after a page reload, from the server's credential status and the local copy.
// Table in specs/anonymous-voting-web.spec.md, section 5.
export async function recover(
  deps: FlowDeps,
  electionId: string,
): Promise<FlowState> {
  const { credentialIssued } = await deps.api.getCredentialStatus(electionId)
  const credential = deps.store.load(electionId, deps.now())

  if (!credentialIssued) {
    if (credential) deps.store.clear(electionId)
    return { status: 'idle', electionId }
  }
  if (!credential) return { status: 'lost', electionId }
  return resolveReceipt(deps, electionId, credential, { unknownOnError: true })
}
