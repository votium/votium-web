import type { ReactNode } from 'react'
import { AppLogo } from '@/shared/components/AppLogo'

interface PageHeaderProps {
  children?: ReactNode
}

export function PageHeader({ children }: PageHeaderProps) {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <AppLogo />
        {children}
      </div>
    </header>
  )
}
