import { RSABSSA } from '@cloudflare/blindrsa-ts'
import { bytesToHex, hexToBytes } from './encoding'

// RFC 9474 RSABSSA-SHA384-PSS-Deterministic, the variant used by the API.
const suite = RSABSSA.SHA384.PSS.Deterministic()

// Converts the server's SPKI PEM to DER bytes.
function pemToSpki(pem: string): Uint8Array {
  const body = pem
    .replace('-----BEGIN PUBLIC KEY-----', '')
    .replace('-----END PUBLIC KEY-----', '')
    .replace(/\s+/g, '')
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
}

export interface BlindedBallot {
  // Sent to the server. The server learns nothing about the message.
  blindedMessageHex: string
  // Turns the server's blind signature into a signature over the message. Keeps the blinding
  // factor inside this closure: it is never exposed.
  unblind: (blindSignatureHex: string) => Promise<string>
}

export async function blindBallot(
  publicKeyPem: string,
  message: Uint8Array,
): Promise<BlindedBallot> {
  const publicKey = await globalThis.crypto.subtle.importKey(
    'spki',
    new Uint8Array(pemToSpki(publicKeyPem)),
    { name: 'RSA-PSS', hash: 'SHA-384' },
    true,
    ['verify'],
  )
  const prepared = suite.prepare(message)
  const { blindedMsg, inv } = await suite.blind(publicKey, prepared)
  return {
    blindedMessageHex: bytesToHex(blindedMsg),
    unblind: async (blindSignatureHex: string) => {
      const sig = await suite.finalize(
        publicKey,
        prepared,
        hexToBytes(blindSignatureHex),
        inv,
      )
      return bytesToHex(sig)
    },
  }
}
