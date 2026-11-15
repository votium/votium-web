import { useEffect, useState } from 'react'
import type { Ballot } from '../types/voting.types'
import { ballot as ballotService } from '../services/voting.service'
import { errorMessage } from '../lib/errors'

export function useBallot(electionId: string) {
  const [ballot, setBallot] = useState<Ballot | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    ballotService(electionId)
      .then((b) => alive && setBallot(b))
      .catch((e) => alive && setError(errorMessage(e)))
    return () => {
      alive = false
    }
  }, [electionId])

  return { ballot, error }
}
