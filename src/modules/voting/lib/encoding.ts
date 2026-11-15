export const toB64 = (u: Uint8Array) => {
  let s = ''
  u.forEach((b) => (s += String.fromCharCode(b)))
  return btoa(s)
}

export const fromB64 = (s: string) =>
  Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export const toHex = (u: Uint8Array) =>
  [...u].map((b) => b.toString(16).padStart(2, '0')).join('')

export const pemToDer = (pem: string) =>
  fromB64(pem.replace(/-----[^-]+-----|\s/g, ''))

export const rand = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min))

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
