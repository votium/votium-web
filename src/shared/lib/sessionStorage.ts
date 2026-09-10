export const AUTH_SESSION_KEY = 'votium.auth'
export const MFA_SESSION_KEY = 'votium.mfa'
export const ELECTOR_MFA_SESSION_KEY = 'votium.elector.mfa'

export function readSession<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key)
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function writeSession(key: string, value: unknown): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable or quota exceeded; ignore.
  }
}

export function removeSession(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // Storage unavailable; ignore.
  }
}
