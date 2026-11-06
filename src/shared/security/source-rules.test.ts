import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Walks src/ and returns every non-test source file.
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)
      ? [path]
      : []
  })
}

const SRC = join(process.cwd(), 'src')

describe('source rules', () => {
  it('no dangerouslySetInnerHTML anywhere in src', () => {
    const offenders = sourceFiles(SRC).filter((f) =>
      readFileSync(f, 'utf8').includes('dangerouslySetInnerHTML'),
    )
    expect(offenders).toEqual([])
  })

  it('localStorage is never used for credentials', () => {
    const offenders = sourceFiles(
      join(SRC, 'modules', 'anonymous-voting'),
    ).filter((f) => /\blocalStorage\./.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })

  it('Math.random is never used by the voting code', () => {
    const offenders = sourceFiles(
      join(SRC, 'modules', 'anonymous-voting'),
    ).filter((f) => /Math\.random\(/.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })

  it('the vote service never attaches the API client (no cookie, no bearer on the vote)', () => {
    const service = readFileSync(
      join(
        SRC,
        'modules',
        'anonymous-voting',
        'services',
        'anonymous-voting.api.ts',
      ),
      'utf8',
    )
    const start = service.indexOf('export async function castVote')
    const voteFn = service.slice(start, service.indexOf('\nexport ', start + 1))
    expect(voteFn).toContain("credentials: 'omit'")
    expect(voteFn).not.toContain('apiClient')
    expect(voteFn).not.toContain('Authorization')
  })
})
