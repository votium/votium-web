import { describe, expect, it } from 'vitest'
import { buildCsp, originOf } from './csp'

const directives = (policy: string) =>
  Object.fromEntries(
    policy
      .split(';')
      .map((d) => d.trim().split(' '))
      .map(([name, ...values]) => [name, values]),
  )

describe('Content-Security-Policy', () => {
  const policy = buildCsp('https://api.votium.example')

  it('scripts never allow inline code or eval', () => {
    const script = directives(policy)['script-src']
    expect(script).toEqual(["'self'"])
    expect(policy).not.toMatch(/script-src[^;]*unsafe-inline/)
    expect(policy).not.toMatch(/script-src[^;]*unsafe-eval/)
  })

  it('connections are limited to the app and the API origin', () => {
    expect(directives(policy)['connect-src']).toEqual([
      "'self'",
      'https://api.votium.example',
    ])
  })

  it('blocks plugins and framing', () => {
    expect(directives(policy)['object-src']).toEqual(["'none'"])
    expect(directives(policy)['frame-ancestors']).toEqual(["'none'"])
  })

  it('without an absolute API url, connect-src stays same-origin', () => {
    expect(directives(buildCsp(''))['connect-src']).toEqual(["'self'"])
  })

  it('originOf extracts the origin only', () => {
    expect(originOf('https://api.votium.example/some/path')).toBe(
      'https://api.votium.example',
    )
    expect(originOf('/relative')).toBe('')
    expect(originOf(undefined)).toBe('')
  })
})
