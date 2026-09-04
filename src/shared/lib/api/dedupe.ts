const inFlight = new Map<string, Promise<unknown>>()

export function deduplicateRequest<T>(
  key: string,
  factory: () => Promise<T>,
): Promise<T> {
  const existing = inFlight.get(key)
  if (existing) return existing as Promise<T>
  const promise = factory().finally(() => {
    inFlight.delete(key)
  })
  inFlight.set(key, promise)
  return promise
}
