// PROVISIONAL (decisión 10 del plan): the ballot id and the blind signature are kept in
// sessionStorage so the elector can retry the vote after a page reload. Risk accepted
// temporarily: an XSS can read them and consume the ballot first. Pending review with the team.
// If rejected, drop this module and keep the credential in memory only.
//
// The Schnorr secret x is stored with the signature. Without it the proof cannot be regenerated
// after a reload, so the vote could not be retried at all. It is as sensitive as the signature.

export interface StoredCredential {
  ballotId: string
  signatureHex: string
  // Schnorr secret x, hex. Needed to regenerate the proof on retry.
  secretHex: string
  // Epoch milliseconds. After this instant the credential is discarded.
  expiresAt: number
}

export const CREDENTIAL_TTL_MS = 2 * 60 * 60 * 1000

const keyOf = (electionId: string, part: 'ballotId' | 'credential') =>
  `votium.anonymousVoting.${electionId}.${part}`

export interface CredentialStore {
  save(electionId: string, credential: StoredCredential): void
  load(electionId: string, now: number): StoredCredential | null
  clear(electionId: string): void
}

// Browser implementation over sessionStorage. The browser local store is not used here.
export const sessionCredentialStore: CredentialStore = {
  save(electionId, credential) {
    sessionStorage.setItem(keyOf(electionId, 'ballotId'), credential.ballotId)
    sessionStorage.setItem(
      keyOf(electionId, 'credential'),
      JSON.stringify({
        signatureHex: credential.signatureHex,
        secretHex: credential.secretHex,
        expiresAt: credential.expiresAt,
      }),
    )
  },

  load(electionId, now) {
    const ballotId = sessionStorage.getItem(keyOf(electionId, 'ballotId'))
    const raw = sessionStorage.getItem(keyOf(electionId, 'credential'))
    if (!ballotId || !raw) return null
    let parsed: Omit<StoredCredential, 'ballotId'>
    try {
      parsed = JSON.parse(raw) as Omit<StoredCredential, 'ballotId'>
    } catch {
      this.clear(electionId)
      return null
    }
    if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= now) {
      this.clear(electionId)
      return null
    }
    return { ballotId, ...parsed }
  },

  clear(electionId) {
    sessionStorage.removeItem(keyOf(electionId, 'ballotId'))
    sessionStorage.removeItem(keyOf(electionId, 'credential'))
  },
}
