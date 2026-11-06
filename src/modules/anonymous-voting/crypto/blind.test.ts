import { describe, expect, it } from 'vitest'
import { RSABSSA } from '@cloudflare/blindrsa-ts'
import { blindBallot } from './blind'
import { buildBallotMessage } from './ballot-message'

// Plays the server: generates a key, blind-signs, and returns the PEM the client would receive.
async function serverKey() {
  const suite = RSABSSA.SHA384.PSS.Deterministic()
  const { publicKey, privateKey } = await suite.generateKey({
    publicExponent: Uint8Array.from([1, 0, 1]),
    modulusLength: 2048,
  })
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', publicKey))
  const b64 = btoa(String.fromCharCode(...spki))
  const pem = `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----\n`
  return { suite, privateKey, publicKey, pem }
}

describe('blind signature (client)', () => {
  it('round trip: the unblinded signature verifies on the ballot message', async () => {
    const server = await serverKey()
    const message = buildBallotMessage(
      'election-1',
      '5b1e8a3c-6f2d-4c1a-9b7e-0d3f2a1c9e10',
    )
    const ballot = await blindBallot(server.pem, message)

    const blindSig = await server.suite.blindSign(
      server.privateKey,
      Uint8Array.from(Buffer.from(ballot.blindedMessageHex, 'hex')),
    )
    const sigHex = await ballot.unblind(Buffer.from(blindSig).toString('hex'))

    const ok = await server.suite.verify(
      server.publicKey,
      Uint8Array.from(Buffer.from(sigHex, 'hex')),
      message,
    )
    expect(ok).toBe(true)
  })

  it('the blinded message is 256 bytes and does not contain the plain message', async () => {
    const server = await serverKey()
    const ballotId = '5b1e8a3c-6f2d-4c1a-9b7e-0d3f2a1c9e10'
    const ballot = await blindBallot(
      server.pem,
      buildBallotMessage('election-1', ballotId),
    )
    expect(ballot.blindedMessageHex).toHaveLength(512)
    expect(ballot.blindedMessageHex).not.toContain(
      Buffer.from(ballotId).toString('hex'),
    )
  })
})
