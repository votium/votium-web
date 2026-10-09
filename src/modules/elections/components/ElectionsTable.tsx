import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Plus } from 'lucide-react'
import { Badge, Button, Card, DataTable, Tooltip } from '@/shared/components/ui'
import type { DataTableFilter } from '@/shared/components/ui'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { routeTo } from '@/shared/utils/routes'
import {
  ELECTION_STATUS_BADGE_META,
  ELECTION_STATUS_FILTER_OPTIONS,
} from '../election.constants'
import { PAGE_SIZE_OPTIONS, useElections } from '../hooks'
import type { ElectionListItem } from '../types'

function ElectionCard({ election }: { election: ElectionListItem }) {
  const meta = ELECTION_STATUS_BADGE_META[election.currentStatus]
  const description = election.description.trim()

  return (
    <Card className="h-full">
      <Link
        to={routeTo(ROUTES.protected.management.electionShow, {
          id: election.id,
        })}
        aria-label={`${election.name}, ${meta.label}`}
        className="focus-visible:ring-primary-500 flex h-full min-h-11 flex-col gap-2 rounded-lg p-5 transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:outline-none"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="text-base font-semibold text-neutral-900">
            {election.name}
          </span>
          <ArrowUpRight
            className="text-primary-600 mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
        </span>
        {description && (
          <span className="line-clamp-2 text-sm leading-relaxed text-neutral-600">
            {description}
          </span>
        )}
        <span className="mt-auto pt-2">
          <Badge variant={meta.variant} dot={meta.dot}>
            {meta.label}
          </Badge>
        </span>
      </Link>
    </Card>
  )
}

export function ElectionsTable() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const canManage = user?.role === USER_ROLES.ADMINISTRATOR
  const {
    elections,
    total,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateName,
    updateStatus,
    updateStartDate,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useElections()

  const filtersDefinition: DataTableFilter[] = [
    {
      id: 'name',
      label: 'Nombre',
      type: 'search',
      value: filters.name,
      onChange: updateName,
      placeholder: 'Buscar por nombre…',
    },
    {
      id: 'status',
      label: 'Estado',
      type: 'select',
      value: filters.status,
      onChange: updateStatus,
      options: ELECTION_STATUS_FILTER_OPTIONS,
    },
    {
      id: 'startDate',
      label: 'Fecha de inicio',
      type: 'date',
      value: filters.startDate,
      onChange: updateStartDate,
    },
  ]

  return (
    <DataTable<ElectionListItem>
      rows={elections}
      total={total}
      page={page}
      pageSize={limit}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      rowKey={(election) => election.id}
      isLoading={isLoading}
      error={error?.message ?? null}
      onRetry={reload}
      itemLabel="elecciones"
      filters={filtersDefinition}
      renderCard={(election) => <ElectionCard election={election} />}
      toolbarActions={
        canManage ? (
          <Tooltip label="Crear una nueva elección" side="top">
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() =>
                navigate(ROUTES.protected.management.electionCreate)
              }
            >
              Crear elección
            </Button>
          </Tooltip>
        ) : undefined
      }
      empty={
        hasActiveFilters
          ? {
              title: 'No se encontraron elecciones',
              description:
                'Ninguna elección coincide con los filtros actuales. Limpia los filtros para ver todos los resultados.',
              action: (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              ),
            }
          : {
              title: 'No hay elecciones registradas',
              description: canManage
                ? 'Las elecciones se crean desde el botón "Crear elección".'
                : 'Aún no hay elecciones registradas en el sistema.',
            }
      }
    />
  )
}
