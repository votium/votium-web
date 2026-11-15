import {
  readSession,
  writeSession,
  removeSession,
} from '@/shared/lib/sessionStorage'
import type { VoteSession } from '../types/voting.types'

const k = (userId: string, electionId: string) =>
  `votium:session:${userId}:${electionId}`

export const loadSession = (u: string, e: string) =>
  readSession<VoteSession>(k(u, e))

export const saveSession = (u: string, e: string, s: VoteSession) =>
  writeSession(k(u, e), s)

export const clearSession = (u: string, e: string) => removeSession(k(u, e))

export const clearAllSessions = () => {
  const prefix = 'votium:session:'
  for (let i = 0; i < window.sessionStorage.length; i++) {
    const key = window.sessionStorage.key(i)
    if (key && key.startsWith(prefix)) {
      removeSession(key)
    }
  }
}
