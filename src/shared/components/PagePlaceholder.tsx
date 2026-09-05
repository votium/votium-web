import { useId, type ReactNode } from 'react'
import { usePage } from '@/shared/hooks/usePage'

interface PagePlaceholderProps {
  title: string
  description?: string
  children?: ReactNode
}

export function PagePlaceholder({
  title,
  description,
  children,
}: PagePlaceholderProps) {
  const titleId = useId()
  usePage(title)

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        {title}
      </h1>
      {description && <p className="text-neutral-600">{description}</p>}
      {children && (
        <div className="rounded-lg border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
          {children}
        </div>
      )}
    </section>
  )
}
