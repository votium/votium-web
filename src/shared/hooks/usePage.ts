import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function usePage(title: string): void {
  const location = useLocation()

  useEffect(() => {
    document.title = `${title} — Votium`
  }, [title])

  useEffect(() => {
    if (location.key === 'default') {
      return
    }
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [location.key])
}
