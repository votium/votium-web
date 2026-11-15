import { useId } from 'react'
import { Link } from 'react-router-dom'
import { Vote } from 'lucide-react'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Skeleton,
  SkeletonText,
} from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useElectorUpcomingElections } from '../hooks'
import { ElectorActiveElectionCard } from './ElectorActiveElectionCard'

const guideLinkClasses =
  'focus-visible:ring-ring inline-flex h-9 items-center justify-center rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'

function activeElectionsErrorMessage(error: ApiError): string {
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  return error.message
}

function ActiveElectionSkeleton() {
  return (
    <Card>
      <div role="status" aria-live="polite" className="space-y-4 p-5 sm:p-6">
        <p className="sr-only">Cargando elecciones activas…</p>
        <div className="flex items-start justify-between gap-3">
          <div className="w-full space-y-2">
            <Skeleton variant="text" className="h-7 w-3/4" />
            <Skeleton variant="text" className="h-4 w-1/2" />
          </div>
          <Skeleton variant="rect" className="h-6 w-20 rounded-full" />
        </div>
        <SkeletonText lines={2} />
        <Skeleton variant="rect" className="h-11 w-full" />
      </div>
    </Card>
  )
}

export function ElectorActiveElectionsSection() {
  const titleId = useId()
  const { elections, isLoading, error, reload } = useElectorUpcomingElections()

  return (
    <section aria-labelledby={titleId} className="space-y-3">
      <h2 id={titleId} className="text-sm font-semibold text-neutral-700">
        Elecciones activas
      </h2>

      {isLoading ? (
        <ActiveElectionSkeleton />
      ) : error ? (
        <div className="space-y-3">
          <Alert variant="error" title="No se pudieron cargar las elecciones">
            {activeElectionsErrorMessage(error)}
          </Alert>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : elections.length === 0 ? (
        <EmptyState
          title="No hay elecciones activas"
          description="Cuando se abra una elección en la que puedas participar, aparecerá aquí."
          icon={<Vote />}
          action={
            <Link
              to={ROUTES.protected.elector.guide}
              className={guideLinkClasses}
            >
              Ver guía de usuario
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {elections.map((election) => (
            <ElectorActiveElectionCard key={election.id} election={election} />
          ))}
        </div>
      )}
    </section>
  )
}
