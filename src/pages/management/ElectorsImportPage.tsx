import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ElectorImportForm } from '@/modules/electors'
import { ROUTES } from '@/shared/config/constants'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorsImportPage() {
  usePage('Cargar votantes')

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Link
          to={ROUTES.protected.management.electors}
          className="text-primary-500 focus-visible:ring-primary-500 hover:text-primary-600 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a la lista de votantes
        </Link>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Cargar votantes por archivo CSV
        </h1>
      </div>
      <ElectorImportForm />
    </div>
  )
}
