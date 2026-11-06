import { describe, expect, it } from 'vitest'
import {
  anonymousLabRoute,
  anonymousVotingRoutes,
} from './anonymous-voting.routes'

describe('anonymous voting routes', () => {
  it('registers product vote and results routes', () => {
    expect(anonymousVotingRoutes().map((r) => r.path)).toEqual([
      'elections/:id/vote',
      'elections/:id/results',
    ])
  })

  it('the laboratory is a separate route, never part of the product list', () => {
    expect(anonymousVotingRoutes().map((r) => r.path)).not.toContain(
      'elections/:id/vote/lab',
    )
    expect(anonymousLabRoute().path).toBe('elections/:id/vote/lab')
  })
})
