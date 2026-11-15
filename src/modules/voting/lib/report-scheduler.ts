import { reportVoted } from '../services/voting.service'
import { ApiError } from './errors'
import { rand } from './encoding'

const PREFIX = 'votium:report:'
const key = (userId: string, electionId: string) =>
  `${PREFIX}${userId}:${electionId}`
const scheduled = new Set<string>()

export const queueReport = (userId: string, electionId: string) =>
  localStorage.setItem(
    key(userId, electionId),
    String(Date.now() + rand(2 * 60_000, 10 * 60_000)),
  )

export const hasPendingReport = (userId: string, electionId: string) =>
  localStorage.getItem(key(userId, electionId)) !== null

/** Solo procesa los reportes del usuario actual. */
export function scheduleReports(userId: string) {
  const mine = `${PREFIX}${userId}:`
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const kk = localStorage.key(i)
    if (kk?.startsWith(mine)) keys.push(kk)
  }
  for (const kk of keys) {
    if (scheduled.has(kk)) continue
    scheduled.add(kk)
    const electionId = kk.slice(mine.length)
    const due = Number(localStorage.getItem(kk))
    setTimeout(() => send(kk, electionId), Math.max(0, due - Date.now()))
  }
}

async function send(kk: string, electionId: string) {
  try {
    await reportVoted(electionId)
    localStorage.removeItem(kk)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) localStorage.removeItem(kk) // nada que reportar
    // 401 o red caída: queda programado para la próxima carga de la app
  } finally {
    scheduled.delete(kk)
  }
}
