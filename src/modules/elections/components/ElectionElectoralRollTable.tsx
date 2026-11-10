import { Badge, Button, DataTable } from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { ERROR_MESSAGES } from '@/shared/config/constants'
import type { Elector } from '@/modules/electors'
import type { ApiError } from '@/shared/types/api.types'
import { PAGE_SIZE_OPTIONS, useElectoralRollElectors } from '../hooks'

function fullName(elector: Elector): string {
  return `${elector.firstName} ${elector.lastName}`.trim()
}

function displayValue(value: string | null | undefined): string {
  const trimmed = value?.trim()
  return trimmed ? trimmed : '—'
}

function statusMeta(status: string): {
  variant: 'success' | 'neutral'
  label: string
} {
  if (status === 'ACTIVE') return { variant: 'success', label: 'Activo' }
  if (status === 'INACTIVE') return { variant: 'neutral', label: 'Inactivo' }
  return { variant: 'neutral', label: status }
}

function electoralRollErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.electionRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

interface ElectionElectoralRollTableProps {
  electionId: string
}

export function ElectionElectoralRollTable({
  electionId,
}: ElectionElectoralRollTableProps) {
  const {
    electors,
    total,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateStudentCode,
    updateProgramCode,
    updateIdentification,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useElectoralRollElectors(electionId)

  const columns: DataTableColumn<Elector>[] = [
    {
      id: 'fullName',
      header: 'Nombre completo',
      cell: (elector) => (
        <span className="font-medium text-neutral-900">
          {fullName(elector)}
        </span>
      ),
    },
    {
      id: 'email',
      header: 'Correo electrónico',
      cell: (elector) => displayValue(elector.email),
    },
    {
      id: 'identification',
      header: 'Identificación',
      cell: (elector) => displayValue(elector.identification),
    },
    {
      id: 'studentCode',
      header: 'Código estudiantil',
      cell: (elector) => displayValue(elector.studentCode),
    },
    {
      id: 'programCode',
      header: 'Código del programa académico',
      cell: (elector) => displayValue(elector.programCode),
    },
    {
      id: 'status',
      header: 'Estado',
      cell: (elector) => {
        const meta = statusMeta(elector.status)
        return <Badge variant={meta.variant}>{meta.label}</Badge>
      },
    },
  ]

  const filtersDefinition: DataTableFilter[] = [
    {
      id: 'studentCode',
      label: 'Código estudiantil',
      type: 'search',
      value: filters.studentCode,
      onChange: updateStudentCode,
      placeholder: 'Buscar por código estudiantil…',
    },
    {
      id: 'programCode',
      label: 'Código del programa académico',
      type: 'search',
      value: filters.programCode,
      onChange: updateProgramCode,
      placeholder: 'Buscar por código de programa…',
    },
    {
      id: 'identification',
      label: 'Número de identificación',
      type: 'search',
      value: filters.identification,
      onChange: updateIdentification,
      placeholder: 'Buscar por número de identificación…',
    },
  ]

  return (
    <DataTable<Elector>
      columns={columns}
      rows={electors}
      total={total}
      page={page}
      pageSize={limit}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      rowKey={(elector) => elector.id}
      isLoading={isLoading}
      error={error ? electoralRollErrorMessage(error) : null}
      onRetry={reload}
      itemLabel="votantes"
      filters={filtersDefinition}
      empty={
        hasActiveFilters
          ? {
              title: 'No se encontraron votantes',
              description:
                'Ningún votante coincide con los filtros actuales. Limpia los filtros para ver todos los resultados.',
              action: (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              ),
            }
          : {
              title: 'El padrón de esta elección no tiene votantes registrados',
              description:
                'Los votantes se incorporan al padrón desde el asistente de creación de la elección.',
            }
      }
    />
  )
}

export type { ElectionElectoralRollTableProps }
