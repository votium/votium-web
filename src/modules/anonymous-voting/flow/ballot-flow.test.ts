import { describe, expect, it, vi } from 'vitest'
import {
  issue,
  recover,
  submit,
  type FlowApi,
  type FlowDeps,
  type TraceStep,
} from './ballot-flow'
import type { CredentialStore, StoredCredential } from './credential-store'

const ELECTION = 'election-1'
const BALLOT = '5b1e8a3c-6f2d-4c1a-9b7e-0d3f2a1c9e10'
const SECRET = 'a'.repeat(63) + '1'
const NOW = 1_000_000

// In-memory store with the same expiry rule as the browser implementation.
function memoryStore(
  initial?: StoredCredential,
): CredentialStore & { data: StoredCredential | null } {
  const s = {
    data: initial ?? null,
    save(_: string, c: StoredCredential) {
      s.data = c
    },
    load(_: string, now: number) {
      if (!s.data) return null
      if (s.data.expiresAt <= now) {
        s.data = null
        return null
      }
      return s.data
    },
    clear() {
      s.data = null
    },
  }
  return s
}

const credential = (
  overrides: Partial<StoredCredential> = {},
): StoredCredential => ({
  ballotId: BALLOT,
  signatureHex: 'sig',
  secretHex: SECRET,
  expiresAt: NOW + 60_000,
  ...overrides,
})

function httpError(status: number | undefined, code?: string) {
  return Object.assign(new Error('x'), { status, code })
}

function deps(
  api: Partial<FlowApi>,
  store = memoryStore(),
  trace?: (s: TraceStep) => void,
): FlowDeps {
  const defaults: FlowApi = {
    getPublicKey: () => Promise.resolve({ publicKeyPem: 'pem' }),
    issueCredential: () => Promise.resolve({ blindSignatureHex: 'blind' }),
    getCredentialStatus: () => Promise.resolve({ credentialIssued: false }),
    getReceipt: () => Promise.resolve({ ballotId: BALLOT }),
    castVote: () => Promise.resolve({ receipt: BALLOT }),
  }
  const merged = { ...defaults, ...api } as FlowApi
  // Every entry is a spy, so the tests can count calls whatever the override was.
  const fullApi = Object.fromEntries(
    Object.entries(merged).map(([name, impl]) => [
      name,
      vi.fn(impl as (...args: never[]) => unknown),
    ]),
  ) as unknown as FlowApi
  return {
    api: fullApi,
    crypto: {
      buildMessage: () => new Uint8Array([1]),
      blindBallot: () =>
        Promise.resolve({
          blindedMessageHex: 'b'.repeat(512),
          unblind: () => Promise.resolve('unblinded'),
        }),
      randomSecretHex: () => SECRET,
      commitmentOf: () => 'y'.repeat(64),
      prove: () => ({ y: 'y', t: 't', c: 'c', s: 's' }),
    },
    store,
    now: () => NOW,
    randomUUID: () => BALLOT,
    trace,
  }
}

describe('issue', () => {
  it('stores the credential locally and reaches credential-ready', async () => {
    const store = memoryStore()
    const d = deps({}, store)
    const state = await issue(d, ELECTION)
    expect(state).toEqual({
      status: 'credential-ready',
      electionId: ELECTION,
      ballotId: BALLOT,
    })
    expect(store.data).toMatchObject({
      ballotId: BALLOT,
      signatureHex: 'unblinded',
      secretHex: SECRET,
    })
  })

  it('sends only the blinded message and the commitment, never the ballot id', async () => {
    const d = deps({})
    await issue(d, ELECTION)
    const [, y, blinded] = (d.api.issueCredential as ReturnType<typeof vi.fn>)
      .mock.calls[0] as unknown as [string, string, string]
    expect(y).toBe('y'.repeat(64))
    expect(blinded).toBe('b'.repeat(512))
    expect(
      JSON.stringify(
        (d.api.issueCredential as ReturnType<typeof vi.fn>).mock.calls,
      ),
    ).not.toContain(BALLOT)
  })

  it('reports lost when the server already issued a credential but nothing is stored locally', async () => {
    const d = deps({
      issueCredential: () =>
        Promise.reject(httpError(409, 'BALLOT_CREDENTIAL_ALREADY_ISSUED')),
    })
    expect(await issue(d, ELECTION)).toEqual({
      status: 'lost',
      electionId: ELECTION,
    })
  })

  it('never puts the Schnorr secret into the trace', async () => {
    const steps: TraceStep[] = []
    await issue(
      deps({}, memoryStore(), (s) => steps.push(s)),
      ELECTION,
    )
    const everything = JSON.stringify(steps)
    expect(everything).not.toContain(SECRET)
    expect(steps.map((s) => s.id)).toEqual([
      'message',
      'blinded',
      'signature',
      'unblinded',
      'commitment',
    ])
  })
})

describe('submit', () => {
  it('sends the vote once, clears the credential and returns the receipt', async () => {
    const store = memoryStore(credential())
    const d = deps({}, store)
    const state = await submit(d, ELECTION, 'cand-1')
    expect(state).toMatchObject({ status: 'receipt', receipt: BALLOT })
    expect(d.api.castVote).toHaveBeenCalledTimes(1)
    expect(store.data).toBeNull()
  })

  it('reports lost without calling the server when no credential is stored', async () => {
    const d = deps({})
    expect(await submit(d, ELECTION, 'cand-1')).toEqual({
      status: 'lost',
      electionId: ELECTION,
    })
    expect(d.api.castVote).not.toHaveBeenCalled()
  })

  it('network failure: checks the receipt and never resends the vote', async () => {
    const store = memoryStore(credential())
    const d = deps(
      {
        castVote: () => Promise.reject(httpError(undefined, 'NETWORK')),
        getReceipt: () => Promise.resolve({ ballotId: BALLOT }),
      },
      store,
    )
    expect(await submit(d, ELECTION, 'cand-1')).toMatchObject({
      status: 'receipt',
    })
    expect(d.api.castVote).toHaveBeenCalledTimes(1)
    expect(d.api.getReceipt).toHaveBeenCalledWith(ELECTION, BALLOT)
  })

  it('network failure with a 404 receipt: goes back to credential-ready so the user may retry once', async () => {
    const store = memoryStore(credential())
    const d = deps(
      {
        castVote: () => Promise.reject(httpError(undefined)),
        getReceipt: () => Promise.reject(httpError(404)),
      },
      store,
    )
    expect(await submit(d, ELECTION, 'cand-1')).toEqual({
      status: 'credential-ready',
      electionId: ELECTION,
      ballotId: BALLOT,
    })
    expect(store.data).not.toBeNull()
    expect(d.api.castVote).toHaveBeenCalledTimes(1)
  })

  it('network failure and the receipt check also fails: unknown, still no resend', async () => {
    const d = deps(
      {
        castVote: () => Promise.reject(httpError(503)),
        getReceipt: () => Promise.reject(httpError(undefined)),
      },
      memoryStore(credential()),
    )
    expect(await submit(d, ELECTION, 'cand-1')).toMatchObject({
      status: 'unknown',
    })
    expect(d.api.castVote).toHaveBeenCalledTimes(1)
  })

  it('a definitive rejection (422) is shown as rejected and does not check the receipt', async () => {
    const d = deps(
      { castVote: () => Promise.reject(httpError(422, 'INVALID_PROOF')) },
      memoryStore(credential()),
    )
    expect(await submit(d, ELECTION, 'cand-1')).toMatchObject({
      status: 'rejected',
      errorCode: 'INVALID_PROOF',
    })
    expect(d.api.getReceipt).not.toHaveBeenCalled()
  })

  it('BALLOT_ALREADY_USED resolves through the receipt', async () => {
    const d = deps(
      { castVote: () => Promise.reject(httpError(409, 'BALLOT_ALREADY_USED')) },
      memoryStore(credential()),
    )
    expect(await submit(d, ELECTION, 'cand-1')).toMatchObject({
      status: 'receipt',
    })
  })

  it('an expired credential is treated as lost', async () => {
    const d = deps({}, memoryStore(credential({ expiresAt: NOW - 1 })))
    expect(await submit(d, ELECTION, 'cand-1')).toEqual({
      status: 'lost',
      electionId: ELECTION,
    })
  })
})

describe('recover (after a reload)', () => {
  it('not issued: idle, and any stale local copy is removed', async () => {
    const store = memoryStore(credential())
    expect(await recover(deps({}, store), ELECTION)).toEqual({
      status: 'idle',
      electionId: ELECTION,
    })
    expect(store.data).toBeNull()
  })

  it('issued and receipt found: shows the receipt', async () => {
    const store = memoryStore(credential())
    expect(
      await recover(
        deps(
          {
            getCredentialStatus: () =>
              Promise.resolve({ credentialIssued: true }),
          },
          store,
        ),
        ELECTION,
      ),
    ).toMatchObject({ status: 'receipt' })
    expect(store.data).toBeNull()
  })

  it('issued, receipt 404, credential still local: credential-ready for one retry', async () => {
    const d = deps(
      {
        getCredentialStatus: () => Promise.resolve({ credentialIssued: true }),
        getReceipt: () => Promise.reject(httpError(404)),
      },
      memoryStore(credential()),
    )
    expect(await recover(d, ELECTION)).toMatchObject({
      status: 'credential-ready',
      ballotId: BALLOT,
    })
  })

  it('issued but no local credential: lost', async () => {
    const d = deps({
      getCredentialStatus: () => Promise.resolve({ credentialIssued: true }),
    })
    expect(await recover(d, ELECTION)).toEqual({
      status: 'lost',
      electionId: ELECTION,
    })
  })
})
