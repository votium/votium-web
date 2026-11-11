import { useId } from 'react'
import { LogsTable } from '@/modules/logs'
import { usePage } from '@/shared/hooks/usePage'

export function LogsPage() {
  const titleId = useId()
  usePage('Registros')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Registros
      </h1>
      <LogsTable />
    </section>
  )
}
