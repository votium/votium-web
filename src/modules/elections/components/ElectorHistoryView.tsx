import { useId } from 'react'
import { History, RotateCcw, Search } from 'lucide-react'
import { Button, DataTable, Note } from '@/shared/components/ui'
import type { DataTableFilter } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import {
  ELECTION_STATUS_FILTER_OPTIONS,
  ELECTOR_HISTORY_PRIVACY_NOTE,
} from '../election.constants'
import { PAGE_SIZE_OPTIONS, useElectorElectionHistory } from '../hooks'
import type { ElectorElectionHistoryItem } from '../types'
import { ElectorHistoryCard } from './ElectorHistoryCard'

function historyErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electorInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

interface ElectorHistoryViewProps {
  electorId: string
}

export function ElectorHistoryView({ electorId }: ElectorHistoryViewProps) {
  const titleId = useId()
  const {
    elections,
    total,
    totalPages,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateElectionCode,
    updateStartDate,
    updateEndDate,
    updateStatus,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useElectorElectionHistory(electorId)

  const filtersDefinition: DataTableFilter[] = [
    {
      id: 'electionCode',
      label: 'Código de elección',
      type: 'search',
      value: filters.electionCode,
      onChange: updateElectionCode,
      placeholder: 'Buscar por código…',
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
      label: 'Fecha inicial',
      type: 'date',
      value: filters.startDate,
      onChange: updateStartDate,
    },
    {
      id: 'endDate',
      label: 'Fecha final',
      type: 'date',
      value: filters.endDate,
      onChange: updateEndDate,
    },
  ]

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Elecciones en las que participaste
      </h2>

      <Note variant="info" title={ELECTOR_HISTORY_PRIVACY_NOTE.title}>
        {ELECTOR_HISTORY_PRIVACY_NOTE.description}
      </Note>

      <DataTable<ElectorElectionHistoryItem>
        rows={elections}
        total={total}
        totalPages={totalPages}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        rowKey={(election) => election.id}
        isLoading={isLoading}
        error={error ? historyErrorMessage(error) : null}
        onRetry={reload}
        itemLabel="elecciones"
        labels={{
          tableLabel: 'Elecciones en las que participaste',
          loading: 'Cargando historial de votaciones…',
        }}
        filters={filtersDefinition}
        toolbarActions={
          hasActiveFilters ? (
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={clearFilters}
            >
              Limpiar filtros
            </Button>
          ) : undefined
        }
        renderCard={(election) => <ElectorHistoryCard election={election} />}
        empty={
          hasActiveFilters
            ? {
                title: 'No se encontraron elecciones',
                description:
                  'Ninguna elección coincide con los filtros actuales. Limpia los filtros para ver todo tu historial.',
                icon: <Search />,
                action: (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<RotateCcw className="h-4 w-4" />}
                    onClick={clearFilters}
                  >
                    Limpiar filtros
                  </Button>
                ),
              }
            : {
                title: 'Aún no has participado en ninguna elección',
                description:
                  'Cuando registres tu voto en una elección, aparecerá aquí. Tu voto siempre permanece secreto.',
                icon: <History />,
              }
        }
      />
    </section>
  )
}

export type { ElectorHistoryViewProps }
