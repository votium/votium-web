import type { ReactNode } from 'react'
import { AppLogo } from '@/shared/components/AppLogo'

interface PageHeaderProps {
  leading?: ReactNode
  children?: ReactNode
}

export function PageHeader({ leading, children }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <div className="flex min-w-0 items-center gap-3">
          {leading}
          <AppLogo className="h-8 w-auto shrink-0" />
        </div>
        <div className="flex min-w-0 items-center gap-2">{children}</div>
      </div>
    </header>
  )
}
