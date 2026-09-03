export type ClassValue =
  string | number | bigint | false | null | undefined | ClassValue[]

export function cn(...inputs: ClassValue[]): string {
  const result: string[] = []

  for (const input of inputs) {
    if (!input) continue
    if (
      typeof input === 'string' ||
      typeof input === 'number' ||
      typeof input === 'bigint'
    ) {
      result.push(String(input))
    } else if (Array.isArray(input)) {
      result.push(cn(...input))
    } else if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input)) {
        if (value) result.push(key)
      }
    }
  }

  return result.join(' ').trim()
}
