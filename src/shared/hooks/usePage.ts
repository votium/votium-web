import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

export function usePage(title: string): void {
  const location = useLocation()
  const lastPathname = useRef(location.pathname)

  useEffect(() => {
    document.title = `${title} — Votium`
  }, [title])

  useEffect(() => {
    if (location.key === 'default') {
      return
    }
    if (lastPathname.current === location.pathname) {
      return
    }
    lastPathname.current = location.pathname
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [location.key, location.pathname])
}
