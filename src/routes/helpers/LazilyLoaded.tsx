import { Suspense, type ComponentType, type LazyExoticComponent } from 'react'

interface LazilyLoadedProps {
  component: LazyExoticComponent<ComponentType>
}

export function LazilyLoaded({ component: Component }: LazilyLoadedProps) {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Component />
    </Suspense>
  )
}

export function LoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center"
    >
      <span className="text-sm text-neutral-500">Loading…</span>
    </div>
  )
}
