import { Badge, Button, DataTable, Tooltip } from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { routeTo } from '@/shared/utils/routes'
import { Eye, Pencil, Power, Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PAGE_SIZE_OPTIONS, useElectors } from '../hooks'
import { ElectorFormModal } from './ElectorFormModal'
import { ElectorStatusConfirmDialog } from './ElectorStatusConfirmDialog'
import type { Elector } from '../types'

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE', label: 'Inactivo' },
]

function fullName(elector: Elector): string {
  return `${elector.firstName} ${elector.lastName}`.trim()
}

function RowActions({
  elector,
  onEdit,
  onToggleStatus,
}: {
  elector: Elector
  onEdit: (elector: Elector) => void
  onToggleStatus: (elector: Elector) => void
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const canManage = user?.role === USER_ROLES.ADMINISTRATOR
  const name = fullName(elector)
  const isActive = elector.status === 'ACTIVE'

  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip label="Ver detalle" side="top">
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={`Ver detalle de ${name}`}
          onClick={() =>
            navigate(
              routeTo(ROUTES.protected.management.electorShow, {
                id: elector.id,
              }),
            )
          }
          icon={<Eye className="h-4 w-4" />}
        />
      </Tooltip>
      {canManage && (
        <>
          <Tooltip label="Editar votante" side="top">
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              aria-label={`Editar ${name}`}
              onClick={() => onEdit(elector)}
              icon={<Pencil className="h-4 w-4" />}
            />
          </Tooltip>
          <Tooltip
            label={isActive ? 'Desactivar votante' : 'Activar votante'}
            side="top"
          >
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${name}`}
              onClick={() => onToggleStatus(elector)}
              icon={<Power className="h-4 w-4" />}
            />
          </Tooltip>
        </>
      )}
    </div>
  )
}

export function ElectorsTable() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const canManage = user?.role === USER_ROLES.ADMINISTRATOR
  const [statusTarget, setStatusTarget] = useState<Elector | null>(null)
  const [editingElector, setEditingElector] = useState<Elector | null>(null)
  const {
    electors,
    total,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateName,
    updateStudentCode,
    updateProgramCode,
    updateStatus,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useElectors()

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
    { id: 'studentCode', header: 'Código de estudiante' },
    { id: 'programCode', header: 'Código de programa' },
    { id: 'email', header: 'Correo' },
    {
      id: 'status',
      header: 'Estado',
      cell: (elector) => (
        <Badge variant={elector.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {elector.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Acciones',
      align: 'end',
      cell: (elector) => (
        <RowActions
          elector={elector}
          onEdit={setEditingElector}
          onToggleStatus={setStatusTarget}
        />
      ),
    },
  ]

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
      id: 'studentCode',
      label: 'Código de estudiante',
      type: 'search',
      value: filters.studentCode,
      onChange: updateStudentCode,
      placeholder: 'Buscar por código de estudiante…',
    },
    {
      id: 'programCode',
      label: 'Código de programa',
      type: 'search',
      value: filters.programCode,
      onChange: updateProgramCode,
      placeholder: 'Buscar por código de programa…',
    },
    {
      id: 'status',
      label: 'Estado',
      type: 'select',
      value: filters.status,
      onChange: updateStatus,
      options: STATUS_OPTIONS,
    },
  ]

  return (
    <>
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
        error={error?.message ?? null}
        onRetry={reload}
        itemLabel="votantes"
        filters={filtersDefinition}
        toolbarActions={
          canManage ? (
            <Tooltip
              label="Importar votantes masivamente desde un archivo CSV"
              side="top"
            >
              <Button
                size="sm"
                icon={<Upload className="h-4 w-4" />}
                onClick={() =>
                  navigate(ROUTES.protected.management.electorsImport)
                }
              >
                Cargar votantes
              </Button>
            </Tooltip>
          ) : undefined
        }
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
                title: 'No hay votantes registrados',
                description:
                  'Los votantes se incorporan mediante la carga masiva, disponible próximamente en el módulo de administración.',
              }
        }
      />
      {editingElector && (
        <ElectorFormModal
          key={editingElector.id}
          electorId={editingElector.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditingElector(null)
          }}
          onSuccess={reload}
        />
      )}
      {statusTarget && (
        <ElectorStatusConfirmDialog
          key={statusTarget.id}
          elector={statusTarget}
          open
          onOpenChange={(open) => {
            if (!open) setStatusTarget(null)
          }}
          onSuccess={reload}
        />
      )}
    </>
  )
}
