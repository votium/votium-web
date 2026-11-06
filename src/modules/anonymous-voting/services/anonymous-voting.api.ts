import { API_ENDPOINTS, ERROR_MESSAGES } from '@/shared/config/constants'
import { envConfig } from '@/shared/config/env.config'
import { apiClient } from '@/shared/lib/api'

// Wire types, matching votium-api specs/anonymous-voting-spec.md section 4.
export interface PublicKeyDTO {
  publicKeyPem: string
  algorithm: string
  keySizeBits: number
}
export interface CredentialDTO {
  blindSignatureHex: string
}
export interface CredentialStatusDTO {
  credentialIssued: boolean
}
export interface ReceiptDTO {
  electionId: string
  ballotId: string
  registeredAt: string
}
export interface ResultsDTO {
  electionId: string
  totalVotes: number
  candidacies: Array<{ candidacyId: string; votes: number }>
  blankVotes: number
}
export interface CastVoteBody {
  candidacyId: string
  ballotId: string
  signatureHex: string
  proof: { y: string; t: string; c: string; s: string }
}

const base = (electionId: string) =>
  `${API_ENDPOINTS.anonymousVoting.base}/${electionId}/anonymous-voting`

export async function getPublicKey(electionId: string): Promise<PublicKeyDTO> {
  const { data } = await apiClient.get<PublicKeyDTO>(
    `${base(electionId)}/public-key`,
  )
  return data
}

// Cookie session (withCredentials). Only the elector's own identity is ever sent this way.
export async function issueCredential(
  electionId: string,
  y: string,
  blindedMessageHex: string,
): Promise<CredentialDTO> {
  const { data } = await apiClient.post<CredentialDTO>(
    `${base(electionId)}/credentials`,
    {
      y,
      blindedMessageHex,
    },
  )
  return data
}

export async function getCredentialStatus(
  electionId: string,
): Promise<CredentialStatusDTO> {
  const { data } = await apiClient.get<CredentialStatusDTO>(
    `${base(electionId)}/credentials/status`,
  )
  return data
}

export async function getReceipt(
  electionId: string,
  ballotId: string,
): Promise<ReceiptDTO> {
  const { data } = await apiClient.get<ReceiptDTO>(
    `${base(electionId)}/receipts/${ballotId}`,
  )
  return data
}

export async function getResults(electionId: string): Promise<ResultsDTO> {
  const { data } = await apiClient.get<ResultsDTO>(
    `${base(electionId)}/results`,
  )
  return data
}

// Spec 4.4: POST /elections/:electionId/anonymous-votes — no /anonymous-voting segment.
const voteUrl = (electionId: string) =>
  `${envConfig.apiUrl ?? ''}${API_ENDPOINTS.anonymousVoting.base}/${electionId}/anonymous-votes`

// The vote is cast with a plain fetch: no cookies (credentials: 'omit'), no Authorization header.
// apiClient would attach both, which would tie the vote to the elector's session at the HTTP layer.
export class VoteRequestError extends Error {
  readonly status: number | undefined
  readonly code: string | undefined

  constructor(status: number | undefined, code: string | undefined) {
    super(ERROR_MESSAGES.unexpected)
    this.status = status
    this.code = code
  }
}

export async function castVote(
  electionId: string,
  body: CastVoteBody,
): Promise<{ receipt: string }> {
  let response: Response
  try {
    response = await fetch(voteUrl(electionId), {
      method: 'POST',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch {
    // No response at all: the outcome is unknown and the caller must check the receipt.
    throw new VoteRequestError(undefined, 'NETWORK')
  }
  if (response.status === 201) {
    return (await response.json()) as { receipt: string }
  }
  let code: string | undefined
  try {
    const payload = (await response.json()) as { error?: string }
    code = payload.error
  } catch {
    code = undefined
  }
  throw new VoteRequestError(response.status, code)
}

// Ballot for electors: GET /api/v1/elections/:id/ballot (existing endpoint, same cookie session).
export interface BallotDTO {
  election: { id: string; name: string }
  candidacies: Array<{
    id: string
    positionNumber: number
    candidate: { id: string; firstName: string; lastName: string }
  }>
  blankVote: { id: string; enabled: boolean }
}

export async function getBallot(electionId: string): Promise<BallotDTO> {
  const { data } = await apiClient.get<BallotDTO>(
    `${API_ENDPOINTS.elections.root}/${electionId}/ballot`,
  )
  return data
}
