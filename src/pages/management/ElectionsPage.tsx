import { useId } from 'react'
import { ElectionsTable } from '@/modules/elections'
import { usePage } from '@/shared/hooks/usePage'

export function ElectionsPage() {
  const titleId = useId()
  usePage('Elecciones')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Elecciones
      </h1>
      <ElectionsTable />
    </section>
  )
}
