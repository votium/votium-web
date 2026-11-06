import { beforeEach, describe, expect, it } from 'vitest'
import { CREDENTIAL_TTL_MS, sessionCredentialStore } from './credential-store'

const ELECTION = 'e1'
const credential = {
  ballotId: 'b1',
  signatureHex: 'sig',
  secretHex: 'sec',
  expiresAt: 5_000,
}

describe('sessionCredentialStore', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('round-trips a credential within its lifetime', () => {
    sessionCredentialStore.save(ELECTION, credential)
    expect(sessionCredentialStore.load(ELECTION, 1_000)).toEqual(credential)
  })

  it('uses sessionStorage only, never localStorage', () => {
    sessionCredentialStore.save(ELECTION, credential)
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBeGreaterThan(0)
  })

  it('discards an expired credential and removes it from storage', () => {
    sessionCredentialStore.save(ELECTION, credential)
    expect(sessionCredentialStore.load(ELECTION, 5_000)).toBeNull()
    expect(sessionStorage.length).toBe(0)
  })

  it('discards corrupted content', () => {
    sessionStorage.setItem('votium.anonymousVoting.e1.ballotId', 'b1')
    sessionStorage.setItem('votium.anonymousVoting.e1.credential', '{not json')
    expect(sessionCredentialStore.load(ELECTION, 1)).toBeNull()
  })

  it('keeps credentials of different elections apart', () => {
    sessionCredentialStore.save(ELECTION, credential)
    expect(sessionCredentialStore.load('other', 1)).toBeNull()
  })

  it('lives two hours', () => {
    expect(CREDENTIAL_TTL_MS).toBe(2 * 60 * 60 * 1000)
  })
})
