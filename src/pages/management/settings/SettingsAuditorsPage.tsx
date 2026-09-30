import { useId } from 'react'
import { AuditorsTable } from '@/modules/users'
import { usePage } from '@/shared/hooks/usePage'

export function SettingsAuditorsPage() {
  const titleId = useId()
  usePage('Auditores')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Auditores
      </h1>
      <AuditorsTable />
    </section>
  )
}
