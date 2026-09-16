import { useId } from 'react'
import { ElectorsTable } from '@/modules/electors'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorsPage() {
  const titleId = useId()
  usePage('Votantes')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Votantes
      </h1>
      <ElectorsTable />
    </section>
  )
}
