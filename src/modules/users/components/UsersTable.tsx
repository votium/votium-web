import { useState } from 'react'
import { Plus, Power } from 'lucide-react'
import { Badge, Button, DataTable, Tooltip } from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { formatDate } from '@/shared/utils/formatters'
import { roleLabel } from '@/shared/utils/roles'
import { PAGE_SIZE_OPTIONS, useUsers } from '../hooks'
import type { User } from '../types'
import { UserFormModal } from './UserFormModal'
import { UserStatusConfirmDialog } from './UserStatusConfirmDialog'

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'DISABLED', label: 'Inactivo' },
]

function fullName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim()
}

interface RowActionsProps {
  user: User
  isCurrentUser: boolean
  onDisable: (user: User) => void
}

function RowActions({ user, isCurrentUser, onDisable }: RowActionsProps) {
  const name = fullName(user)

  if (user.status !== 'ACTIVE') {
    return null
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip
        label={
          isCurrentUser ? 'No puedes desactivar tu propia cuenta' : 'Desactivar'
        }
        side="top"
      >
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          disabled={isCurrentUser}
          aria-label={`Desactivar ${name}`}
          onClick={() => onDisable(user)}
          icon={<Power className="h-4 w-4" />}
        />
      </Tooltip>
    </div>
  )
}

export function UsersTable() {
  const { user: currentUser } = useAuth()
  const {
    users,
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
  } = useUsers(USER_ROLES.ADMINISTRATOR)
  const [modalOpen, setModalOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<User | null>(null)

  const columns: DataTableColumn<User>[] = [
    {
      id: 'fullName',
      header: 'Nombre completo',
      cell: (user) => (
        <span className="font-medium text-neutral-900">{fullName(user)}</span>
      ),
    },
    { id: 'email', header: 'Correo' },
    {
      id: 'role',
      header: 'Rol',
      cell: (user) => roleLabel(user.role.name),
    },
    {
      id: 'status',
      header: 'Estado',
      cell: (user) => (
        <Badge variant={user.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'createdAt',
      header: 'Fecha de creación',
      cell: (user) => formatDate(user.createdAt),
    },
    {
      id: 'actions',
      header: 'Acciones',
      align: 'end',
      cell: (user) => (
        <RowActions
          user={user}
          isCurrentUser={user.id === currentUser?.id}
          onDisable={setStatusTarget}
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
        rows={users}
        total={total}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        rowKey={(user) => user.id}
        isLoading={isLoading}
        error={error?.message ?? null}
        onRetry={reload}
        itemLabel="usuarios"
        filters={filtersDefinition}
        toolbarActions={
          <Button
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setModalOpen(true)}
          >
            Crear usuario
          </Button>
        }
        empty={
          hasActiveFilters
            ? {
                title: 'No se encontraron usuarios',
                description:
                  'Ningún usuario coincide con los filtros actuales. Limpia los filtros para ver todos los resultados.',
                action: (
                  <Button size="sm" variant="secondary" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                ),
              }
            : {
                title: 'No hay usuarios administradores registrados',
                description:
                  'Los usuarios administradores se crean con el botón "Crear usuario".',
              }
        }
      />
      {modalOpen && (
        <UserFormModal
          key="create"
          open={modalOpen}
          onOpenChange={setModalOpen}
          onSuccess={reload}
        />
      )}
      {statusTarget && (
        <UserStatusConfirmDialog
          key={statusTarget.id}
          user={statusTarget}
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
