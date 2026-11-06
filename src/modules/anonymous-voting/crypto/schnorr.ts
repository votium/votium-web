import { ristretto255 } from '@noble/curves/ed25519.js'
import { sha512 } from '@noble/hashes/sha2.js'
import { bytesToHex, randomBytes, utf8 } from './encoding'

// Schnorr proof of knowledge of x with y = x·G on Ristretto255, non-interactive (Fiat-Shamir).
// Must match votium-api src/modules/anonymous-voting/domain/crypto/schnorr-zkp.ts exactly: same
// domain string, same field order, same SHA-512 reduction. The shared vectors enforce this.
const { Point } = ristretto255
const Fn = Point.Fn
const DOMAIN = 'votium-anonymous-voting/schnorr-ristretto255/v1'
const HEX_64 = /^[0-9a-f]{64}$/

export interface SchnorrTranscript {
  electionId: string
  ballotId: string
  // Candidacy UUID, or 'blank'.
  candidacyId: string
}

export interface SchnorrProof {
  y: string
  t: string
  c: string
  s: string
}

function scalarHex(value: bigint): string {
  return value.toString(16).padStart(64, '0')
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  return BigInt(`0x${bytesToHex(bytes)}`)
}

function challenge(tHex: string, yHex: string, t: SchnorrTranscript): bigint {
  const input = [
    DOMAIN,
    tHex,
    yHex,
    t.electionId,
    t.ballotId,
    t.candidacyId,
  ].join('|')
  return Fn.create(bytesToBigInt(sha512(utf8(input))))
}

// Canonical scalar: exactly 64 lowercase hex characters and a value below the group order.
function parseScalar(hex: string): bigint {
  if (!HEX_64.test(hex)) throw new Error('invalid scalar')
  const value = BigInt(`0x${hex}`)
  if (value === 0n || value >= Fn.ORDER) throw new Error('invalid scalar')
  return value
}

// Public commitment y = x·G, lowercase hex. This is what gets registered during issuance.
export function commitmentOf(secretHex: string): string {
  const x = parseScalar(secretHex)
  return bytesToHex(Point.BASE.multiply(x).toBytes())
}

// Fresh random secret x, as 64 hex characters.
export function randomSecretHex(): string {
  let x = 0n
  while (x === 0n) x = Fn.create(bytesToBigInt(randomBytes(64)))
  return scalarHex(x)
}

// Generates a proof with a fresh random nonce r. Never reuse r: a reused nonce reveals x.
export function prove(secretHex: string, t: SchnorrTranscript): SchnorrProof {
  const nonce = Fn.create(bytesToBigInt(randomBytes(64)))
  return proveWithNonce(secretHex, t, scalarHex(nonce))
}

// Deterministic variant, used only by the shared regression vectors.
export function proveWithNonce(
  secretHex: string,
  transcript: SchnorrTranscript,
  nonceHex: string,
): SchnorrProof {
  const x = parseScalar(secretHex)
  const r = parseScalar(nonceHex)
  const y = Point.BASE.multiply(x)
  const commit = Point.BASE.multiply(r)
  const yHex = bytesToHex(y.toBytes())
  const tHex = bytesToHex(commit.toBytes())
  const c = challenge(tHex, yHex, transcript)
  const s = Fn.create(r + c * x)
  return { y: yHex, t: tHex, c: scalarHex(c), s: scalarHex(s) }
}
