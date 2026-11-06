import type { ReactElement } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AnonymousResultsPage } from './AnonymousResultsPage'
import { AnonymousVotePage } from './AnonymousVotePage'
import * as api from '@/modules/anonymous-voting/services/anonymous-voting.api'

vi.mock(
  '@/modules/anonymous-voting/services/anonymous-voting.api',
  async (orig) => {
    const actual =
      await orig<
        typeof import('@/modules/anonymous-voting/services/anonymous-voting.api')
      >()
    return {
      ...actual,
      getBallot: vi.fn(() =>
        Promise.resolve({
          election: { id: 'e1', name: 'Consejo' },
          candidacies: [
            {
              id: 'c1',
              positionNumber: 1,
              candidate: { id: 'p1', firstName: 'Ada', lastName: 'Lovelace' },
            },
          ],
          blankVote: { id: 'blank', enabled: true },
        }),
      ),
      getResults: vi.fn(),
      getCredentialStatus: vi.fn(() =>
        Promise.resolve({ credentialIssued: false }),
      ),
    }
  },
)

const at = (path: string, element: ReactElement) => (
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/portal/elections/:id/vote" element={element} />
      <Route path="/portal/elections/:id/results" element={element} />
    </Routes>
  </MemoryRouter>
)

describe('AnonymousVotePage', () => {
  it('offers the credential button first and no candidacy can be confirmed before a credential exists', async () => {
    render(at('/portal/elections/e1/vote', <AnonymousVotePage />))
    expect(
      await screen.findByRole('button', { name: 'Obtener credencial' }),
    ).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: 'Confirmar voto' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })
})

describe('AnonymousResultsPage', () => {
  it('shows the waiting message while the election is open (409)', async () => {
    vi.mocked(api.getResults).mockRejectedValueOnce(
      Object.assign(new Error('x'), { status: 409 }),
    )
    render(at('/portal/elections/e1/results', <AnonymousResultsPage />))
    expect(
      await screen.findByText(
        'Los resultados se publicarán al terminar la elección.',
      ),
    ).toBeInTheDocument()
  })

  it('shows blank votes as their own row, never inside a candidacy', async () => {
    vi.mocked(api.getResults).mockResolvedValueOnce({
      electionId: 'e1',
      totalVotes: 3,
      candidacies: [{ candidacyId: 'c1', votes: 2 }],
      blankVotes: 1,
    })
    render(at('/portal/elections/e1/results', <AnonymousResultsPage />))
    await waitFor(() =>
      expect(screen.getByText('Votos en blanco')).toBeInTheDocument(),
    )
    expect(
      screen.getByRole('rowheader', { name: 'Votos en blanco' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Total de votos: 3')).toBeInTheDocument()
  })
})
