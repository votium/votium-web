import { useId } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarClock, Clock } from 'lucide-react'
import {
  Alert,
  Button,
  Card,
  CardDescription,
  CardTitle,
  EmptyState,
  Progress,
  Skeleton,
  TabPanel,
  Tabs,
} from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import { formatDate } from '@/shared/utils/formatters'
import { routeTo } from '@/shared/utils/routes'
import { UPCOMING_DAYS_OPTIONS } from '../dashboard.constants'
import { useUpcomingElections } from '../hooks'
import { DashboardSection } from './DashboardSection'
import type { UpcomingElection } from '../types'

interface UpcomingElectionCardProps {
  election: UpcomingElection
}

function UpcomingElectionCard({ election }: UpcomingElectionCardProps) {
  return (
    <Card className="flex h-full flex-col gap-3 p-5">
      <CardTitle>
        <Link
          to={routeTo(ROUTES.protected.management.electionShow, {
            id: election.id,
          })}
          className="focus-visible:ring-primary-500 text-primary-700 inline-flex items-start gap-1.5 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          {election.name}
          <ArrowUpRight
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
        </Link>
      </CardTitle>
      {election.description && (
        <CardDescription className="line-clamp-2">
          {election.description}
        </CardDescription>
      )}
      <dl className="mt-auto space-y-1.5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-neutral-600">Inicio</dt>
          <dd className="font-medium text-neutral-900 tabular-nums">
            {formatDate(election.startDate)}
          </dd>
        </div>
        {election.timeUntilStart && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-neutral-600">Comienza en</dt>
            <dd className="flex items-center gap-1.5 text-neutral-700">
              <Clock
                className="h-4 w-4 shrink-0 text-neutral-500"
                aria-hidden="true"
              />
              {election.timeUntilStart}
            </dd>
          </div>
        )}
      </dl>
      <Progress
        label="Configuración"
        value={election.configurationPercentage}
      />
    </Card>
  )
}

function UpcomingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Cargando próximas elecciones…</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} variant="rect" className="h-44 w-full" />
        ))}
      </div>
    </div>
  )
}

export function UpcomingElections() {
  const tabsId = useId()
  const panelId = useId()
  const { elections, days, setDays, isLoading, error, reload } =
    useUpcomingElections()

  return (
    <DashboardSection
      title="Próximas elecciones"
      description="Elecciones programadas y su avance de configuración."
      icon={CalendarClock}
      aside={
        <Tabs
          idPrefix={tabsId}
          panelId={panelId}
          ariaLabel="Período de próximas elecciones"
          value={String(days)}
          onValueChange={(value) => setDays(Number(value))}
          items={UPCOMING_DAYS_OPTIONS.map((value) => ({
            id: String(value),
            label: `${value} días`,
          }))}
        />
      }
    >
      <TabPanel id={panelId} labelledBy={`${tabsId}-tab-${days}`}>
        {isLoading ? (
          <UpcomingSkeleton />
        ) : error ? (
          <div className="space-y-3">
            <Alert variant="error" title="No se pudieron cargar las elecciones">
              {error.status === 400
                ? ERROR_MESSAGES.dashboardInvalidDays
                : error.status === 403
                  ? ERROR_MESSAGES.forbidden
                  : error.message}
            </Alert>
            <Button variant="secondary" onClick={reload}>
              Reintentar
            </Button>
          </div>
        ) : elections && elections.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" />}
            title="No hay elecciones próximas"
            description={`No hay elecciones programadas para comenzar dentro de los próximos ${days} días.`}
          />
        ) : (
          elections && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {elections.map((election) => (
                <UpcomingElectionCard key={election.id} election={election} />
              ))}
            </div>
          )
        )}
      </TabPanel>
    </DashboardSection>
  )
}
