import { useCallback, useEffect, useRef, useState } from 'react'
import { buildBallotMessage } from '../crypto/ballot-message'
import { blindBallot } from '../crypto/blind'
import { commitmentOf, prove, randomSecretHex } from '../crypto/schnorr'
import * as api from '../services/anonymous-voting.api'
import { sessionCredentialStore } from './credential-store'
import {
  issue,
  recover,
  submit,
  type FlowDeps,
  type FlowState,
  type TraceStep,
} from './ballot-flow'

export interface AnonymousBallotController {
  state: FlowState
  trace: TraceStep[]
  busy: boolean
  issueCredential(): Promise<void>
  submitVote(candidacyId: string): Promise<void>
}

// Production wiring. The state machine itself lives in ballot-flow.ts and is tested without this.
function buildDeps(onTrace: (step: TraceStep) => void): FlowDeps {
  return {
    api,
    crypto: {
      buildMessage: buildBallotMessage,
      blindBallot,
      randomSecretHex,
      commitmentOf,
      prove,
    },
    store: sessionCredentialStore,
    now: () => Date.now(),
    randomUUID: () => globalThis.crypto.randomUUID(),
    trace: onTrace,
  }
}

export function useAnonymousBallot(
  electionId: string,
): AnonymousBallotController {
  const [state, setState] = useState<FlowState>({ status: 'idle', electionId })
  const [trace, setTrace] = useState<TraceStep[]>([])
  const inFlight = useRef(false)

  const deps = useCallback(
    () => buildDeps((step) => setTrace((prev) => [...prev, step])),
    [],
  )

  // Decide the starting state from the server and the local copy, after a reload.
  useEffect(() => {
    let cancelled = false
    recover(deps(), electionId).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [electionId, deps])

  const run = useCallback(async (action: () => Promise<FlowState>) => {
    if (inFlight.current) return
    inFlight.current = true
    try {
      setState(await action())
    } finally {
      inFlight.current = false
    }
  }, [])

  const issueCredential = useCallback(async () => {
    setTrace([])
    setState({ status: 'issuing', electionId })
    await run(() => issue(deps(), electionId))
  }, [deps, electionId, run])

  const submitVote = useCallback(
    async (candidacyId: string) => {
      setState((prev) => ({ ...prev, status: 'submitting' }))
      await run(() => submit(deps(), electionId, candidacyId))
    },
    [deps, electionId, run],
  )

  return {
    state,
    trace,
    busy: state.status === 'issuing' || state.status === 'submitting',
    issueCredential,
    submitVote,
  }
}
