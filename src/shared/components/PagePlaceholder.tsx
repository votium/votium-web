import type { ReactNode } from 'react'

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
  return (
    <section aria-labelledby="page-title" className="space-y-4">
      <h1 id="page-title" className="text-2xl font-semibold text-neutral-900">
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
