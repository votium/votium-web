export interface BallotCandidate {
  candidateId: string
  name: string
  photoUrl: string | null
  position: string
}

export interface Ballot {
  electionId: string
  name: string
  status: string
  startDate: string
  endDate: string
  signingPublicKey: string // SPKI PEM
  messageFormat: string
  candidates: BallotCandidate[]
}

export interface VoteSession {
  nullifier: string
  blindedMessage: string // base64
  inv: string // base64, factor de cegado
  blindSignature?: string
  signature?: string // firma final des-cegada
  castAfter?: number // ms epoch: no emitir el voto antes
}

export type SignatureState =
  | 'NOT_ELIGIBLE'
  | 'ELECTION_NOT_ACTIVE'
  | 'CAN_REQUEST'
  | 'TOKEN_PENDING'
  | 'SIGNATURE_DELIVERED'
  | 'VOTE_REPORTED'
  | 'ALREADY_VOTED'

export interface ParticipationCertificate {
  electionName: string
  votingDate: string
  voterName: string
  voterCode: string
  verificationCode: string
}

export interface MyCertificateItem {
  electionId: string
  electionName: string
  votingDate: string
  status: 'AVAILABLE' | 'PROCESSING'
  verificationCode: string | null
  issuedAt: string | null
}

export interface MyCertificatesResult {
  certificates: MyCertificateItem[]
  page: number
  limit: number
  total: number
  totalPages: number
}
