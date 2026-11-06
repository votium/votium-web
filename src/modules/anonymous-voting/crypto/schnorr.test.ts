import { describe, expect, it } from 'vitest'
import vectors from './vectors/schnorr.json'
import { commitmentOf, prove, proveWithNonce, randomSecretHex } from './schnorr'

const T = {
  electionId: 'election-1',
  ballotId: '5b1e8a3c-6f2d-4c1a-9b7e-0d3f2a1c9e10',
  candidacyId: 'cand-1',
}

describe('Schnorr proof (client)', () => {
  it('reproduces every shared vector byte for byte (same values as the API)', () => {
    for (const v of vectors.cases) {
      expect(proveWithNonce(v.secret, v.transcript, v.nonce)).toEqual(
        v.expected,
      )
    }
  })

  it('the commitment y matches the proof y', () => {
    const secret = randomSecretHex()
    expect(prove(secret, T).y).toBe(commitmentOf(secret))
  })

  it('uses a fresh nonce on every call', () => {
    const secret = randomSecretHex()
    expect(prove(secret, T).t).not.toBe(prove(secret, T).t)
  })

  it('rejects a zero or out-of-range secret', () => {
    expect(() => commitmentOf('0'.repeat(64))).toThrow('invalid scalar')
    expect(() => commitmentOf('f'.repeat(64))).toThrow('invalid scalar')
  })
})
