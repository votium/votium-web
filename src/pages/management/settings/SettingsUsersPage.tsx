import { useId } from 'react'
import { UsersTable } from '@/modules/users'
import { usePage } from '@/shared/hooks/usePage'

export function SettingsUsersPage() {
  const titleId = useId()
  usePage('Usuarios administradores')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Usuarios administradores
      </h1>
      <UsersTable />
    </section>
  )
}
