import { useState } from 'react'
import { Eye, History, RotateCcw, Search } from 'lucide-react'
import { Badge, Button, DataTable, Tooltip } from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { ACTIVITY_ACTION_LABELS } from '@/shared/config/activity-labels'
import { formatDateTime } from '@/shared/utils/formatters'
import { PAGE_SIZE_OPTIONS, useLogs } from '../hooks'
import type { LogEntry } from '../types'
import { ExportLogsButton } from './ExportLogsButton'
import { LogDetailModal } from './LogDetailModal'

function actionLabel(action: string): string | undefined {
  return ACTIVITY_ACTION_LABELS[action]
}

export function LogsTable() {
  const {
    logs,
    total,
    totalPages,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateUserId,
    updateStartDate,
    updateEndDate,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    appliedFilters,
  } = useLogs()
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null)

  const columns: DataTableColumn<LogEntry>[] = [
    {
      id: 'timestamp',
      header: 'Fecha y hora',
      className: 'tabular-nums',
      cell: (log) => formatDateTime(log.timestamp),
    },
    {
      id: 'action',
      header: 'Acción',
      cell: (log) => {
        const label = actionLabel(log.action)
        return (
          <Badge variant={label ? 'info' : 'neutral'} size="sm">
            {label ?? log.action}
          </Badge>
        )
      },
    },
    {
      id: 'userName',
      header: 'Usuario',
      cell: (log) =>
        log.userName ? (
          <span className="block max-w-48 truncate" title={log.userName}>
            {log.userName}
          </span>
        ) : (
          '—'
        ),
    },
    {
      id: 'reason',
      header: 'Motivo',
      cell: (log) =>
        log.reason ? (
          <span className="block max-w-64 truncate" title={log.reason}>
            {log.reason}
          </span>
        ) : (
          '—'
        ),
    },
    {
      id: 'actions',
      header: 'Detalle',
      align: 'end',
      cell: (log) => (
        <Tooltip label="Ver detalle" side="top">
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            aria-label={`Ver detalle del registro ${log.id}`}
            onClick={() => setSelectedLog(log)}
            icon={<Eye className="h-4 w-4" />}
          />
        </Tooltip>
      ),
    },
  ]

  const filtersDefinition: DataTableFilter[] = [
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
    {
      id: 'userId',
      label: 'ID de usuario',
      type: 'search',
      value: filters.userId,
      onChange: updateUserId,
      placeholder: 'UUID del usuario…',
    },
  ]

  return (
    <>
      <DataTable<LogEntry>
        columns={columns}
        rows={logs}
        total={total}
        totalPages={totalPages}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        rowKey={(log) => log.id}
        isLoading={isLoading}
        error={error?.message ?? null}
        onRetry={reload}
        itemLabel="registros"
        labels={{
          tableLabel: 'Tabla de registros del sistema',
          loading: 'Cargando registros…',
        }}
        filters={filtersDefinition}
        toolbarActions={
          <>
            <ExportLogsButton
              filters={appliedFilters}
              total={total}
              disabled={isLoading}
            />
            {hasActiveFilters && (
              <Button
                size="sm"
                variant="secondary"
                icon={<RotateCcw className="h-4 w-4" />}
                onClick={clearFilters}
              >
                Limpiar filtros
              </Button>
            )}
          </>
        }
        empty={
          hasActiveFilters
            ? {
                title: 'No se encontraron registros',
                description:
                  'Ningún registro coincide con los filtros actuales. Limpia los filtros para ver toda la actividad.',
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
                title: 'No hay registros de actividad',
                description:
                  'Las acciones realizadas en el sistema aparecerán aquí.',
                icon: <History />,
              }
        }
      />
      <LogDetailModal
        log={selectedLog}
        open={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLog(null)
        }}
      />
    </>
  )
}
