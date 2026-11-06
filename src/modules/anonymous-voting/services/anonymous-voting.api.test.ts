import { afterEach, describe, expect, it, vi } from 'vitest'
import { castVote, VoteRequestError } from './anonymous-voting.api'

const body = {
  candidacyId: 'cand-1',
  ballotId: '5b1e8a3c-6f2d-4c1a-9b7e-0d3f2a1c9e10',
  signatureHex: 'ab'.repeat(256),
  proof: { y: 'y', t: 't', c: 'c', s: 's' },
}

describe('castVote (anonymous path)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends with credentials omitted and no Authorization header', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ receipt: body.ballotId }), {
          status: 201,
        }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await castVote('e1', body)

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toContain(
      '/api/v1/elections/e1/anonymous-votes',
    )
    expect(init.credentials).toBe('omit')
    const headers = new Headers(init.headers)
    expect(headers.has('Authorization')).toBe(false)
    expect(headers.has('Cookie')).toBe(false)
  })

  it('returns the receipt on 201', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        new Response(JSON.stringify({ receipt: 'R' }), { status: 201 }),
      ),
    )
    expect(await castVote('e1', body)).toEqual({ receipt: 'R' })
  })

  it('maps a network failure to an error without status', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.reject(new TypeError('Failed to fetch')),
    )
    await expect(castVote('e1', body)).rejects.toMatchObject({
      status: undefined,
      code: 'NETWORK',
    })
  })

  it('maps a domain error to its status and code', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        new Response(JSON.stringify({ error: 'BALLOT_ALREADY_USED' }), {
          status: 409,
        }),
      ),
    )
    const error = await castVote('e1', body).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(VoteRequestError)
    expect(error).toMatchObject({ status: 409, code: 'BALLOT_ALREADY_USED' })
  })
})
