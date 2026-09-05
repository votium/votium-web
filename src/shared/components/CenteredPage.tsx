import type { ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

interface CenteredPageProps {
  children: ReactNode
  className?: string
}

export function CenteredPage({ children, className }: CenteredPageProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10"
    >
      <div className={cn('w-full max-w-md', className)}>{children}</div>
    </main>
  )
}
