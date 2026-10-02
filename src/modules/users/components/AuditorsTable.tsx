import { useState } from 'react'
import { Plus, Power, PowerOff, Trash2 } from 'lucide-react'
import { Badge, Button, DataTable, Tooltip } from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { USER_ROLES } from '@/shared/config/constants'
import { formatDate } from '@/shared/utils/formatters'
import { PAGE_SIZE_OPTIONS, useUsers } from '../hooks'
import type { User } from '../types'
import { AuditorDeleteConfirmDialog } from './AuditorDeleteConfirmDialog'
import { AuditorFormModal } from './AuditorFormModal'
import { AuditorStatusConfirmDialog } from './AuditorStatusConfirmDialog'

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'DISABLED', label: 'Inactivo' },
]

function fullName(auditor: User): string {
  return `${auditor.firstName} ${auditor.lastName}`.trim()
}

interface RowActionsProps {
  auditor: User
  onStatusChange: (auditor: User) => void
  onDelete: (auditor: User) => void
}

function RowActions({ auditor, onStatusChange, onDelete }: RowActionsProps) {
  const isActive = auditor.status === 'ACTIVE'
  const name = fullName(auditor)

  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip label={isActive ? 'Desactivar' : 'Activar'} side="top">
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={isActive ? `Desactivar ${name}` : `Activar ${name}`}
          onClick={() => onStatusChange(auditor)}
          icon={
            isActive ? (
              <Power className="h-4 w-4" />
            ) : (
              <PowerOff className="h-4 w-4" />
            )
          }
        />
      </Tooltip>
      <Tooltip label="Eliminar" side="top">
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={`Eliminar ${name}`}
          onClick={() => onDelete(auditor)}
          icon={<Trash2 className="h-4 w-4" />}
        />
      </Tooltip>
    </div>
  )
}

export function AuditorsTable() {
  const {
    users: auditors,
    total,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateSearch,
    updateStatus,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useUsers(USER_ROLES.AUDITOR)
  const [modalOpen, setModalOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<User | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)

  const columns: DataTableColumn<User>[] = [
    {
      id: 'fullName',
      header: 'Nombre completo',
      cell: (auditor) => (
        <span className="font-medium text-neutral-900">
          {fullName(auditor)}
        </span>
      ),
    },
    { id: 'email', header: 'Correo' },
    {
      id: 'status',
      header: 'Estado',
      cell: (auditor) => (
        <Badge variant={auditor.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {auditor.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'createdAt',
      header: 'Fecha de creación',
      cell: (auditor) => formatDate(auditor.createdAt),
    },
    {
      id: 'actions',
      header: 'Acciones',
      align: 'end',
      cell: (auditor) => (
        <RowActions
          auditor={auditor}
          onStatusChange={setStatusTarget}
          onDelete={setDeleteTarget}
        />
      ),
    },
  ]

  const filtersDefinition: DataTableFilter[] = [
    {
      id: 'search',
      label: 'Buscar',
      type: 'search',
      value: filters.search,
      onChange: updateSearch,
      placeholder: 'Buscar por nombre o correo…',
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
      <DataTable<User>
        columns={columns}
        rows={auditors}
        total={total}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        rowKey={(auditor) => auditor.id}
        isLoading={isLoading}
        error={error?.message ?? null}
        onRetry={reload}
        itemLabel="auditores"
        filters={filtersDefinition}
        toolbarActions={
          <Button
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setModalOpen(true)}
          >
            Crear auditor
          </Button>
        }
        empty={
          hasActiveFilters
            ? {
                title: 'No se encontraron auditores',
                description:
                  'Ningún auditor coincide con los filtros actuales. Limpia los filtros para ver todos los resultados.',
                action: (
                  <Button size="sm" variant="secondary" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                ),
              }
            : {
                title: 'No hay auditores registrados',
                description:
                  'Los auditores se crean con el botón "Crear auditor".',
              }
        }
      />
      {modalOpen && (
        <AuditorFormModal
          key="create"
          open={modalOpen}
          onOpenChange={setModalOpen}
          onSuccess={reload}
        />
      )}
      {statusTarget && (
        <AuditorStatusConfirmDialog
          key={statusTarget.id}
          auditor={statusTarget}
          open
          onOpenChange={(open) => {
            if (!open) setStatusTarget(null)
          }}
          onSuccess={reload}
        />
      )}
      {deleteTarget && (
        <AuditorDeleteConfirmDialog
          key={deleteTarget.id}
          auditor={deleteTarget}
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          onSuccess={reload}
        />
      )}
    </>
  )
}
