import { RSABSSA } from '@cloudflare/blindrsa-ts'
import { fromB64, pemToDer, toB64, toHex } from './encoding'

const suite = RSABSSA.SHA384.PSS.Deterministic() // RFC 9474, igual que el backend
const ALG = { name: 'RSA-PSS', hash: 'SHA-384' }

/** Debe ser idéntico al mensaje que verifica el backend y el chaincode. */
export const voteMessage = (electionId: string, nullifier: string) =>
  new TextEncoder().encode(`votium|v1|${electionId}|${nullifier}`)

export const newNullifier = () =>
  toHex(crypto.getRandomValues(new Uint8Array(32))) // 64 caracteres hex

export const importPublicKey = (pem: string) =>
  crypto.subtle.importKey('spki', pemToDer(pem), ALG, true, ['verify'])

export async function blindMessage(pub: CryptoKey, msg: Uint8Array) {
  const { blindedMsg: blindedMessage, inv } = await suite.blind(pub, msg)
  return { blindedMessage: toB64(blindedMessage), inv: toB64(inv) }
}

export async function finalizeSignature(
  pub: CryptoKey,
  msg: Uint8Array,
  blindSignatureB64: string,
  invB64: string,
) {
  const sig = await suite.finalize(
    pub,
    msg,
    fromB64(blindSignatureB64),
    fromB64(invB64),
  )
  if (!(await suite.verify(pub, sig, msg))) throw new Error('INVALID_SIGNATURE') // nunca enviar una firma que no verifica
  return toB64(sig)
}
