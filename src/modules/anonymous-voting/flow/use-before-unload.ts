import { useEffect } from 'react'

// Warns before the page is closed while a vote is in flight. The browser shows its own dialog.
export function useBeforeUnloadWhile(active: boolean): void {
  useEffect(() => {
    if (!active) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [active])
}
