import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, DataTable, Tooltip } from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { routeTo } from '@/shared/utils/routes'
import { Eye, Pencil, Plus, Power } from 'lucide-react'
import { PAGE_SIZE_OPTIONS, useCandidates } from '../hooks'
import { CandidateFormModal } from './CandidateFormModal'
import { CandidateStatusConfirmDialog } from './CandidateStatusConfirmDialog'
import type { Candidate, CandidateFormMode } from '../types'

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE', label: 'Inactivo' },
]

function fullName(candidate: Candidate): string {
  return `${candidate.firstName} ${candidate.lastName}`.trim()
}

interface RowActionsProps {
  candidate: Candidate
  canManage: boolean
  onEdit: (candidate: Candidate) => void
  onToggleStatus: (candidate: Candidate) => void
}

function RowActions({
  candidate,
  canManage,
  onEdit,
  onToggleStatus,
}: RowActionsProps) {
  const navigate = useNavigate()
  const name = fullName(candidate)
  const isActive = candidate.status === 'ACTIVE'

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
              routeTo(ROUTES.protected.management.candidateShow, {
                id: candidate.id,
              }),
            )
          }
          icon={<Eye className="h-4 w-4" />}
        />
      </Tooltip>
      {canManage && (
        <>
          <Tooltip label="Editar candidato" side="top">
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              aria-label={`Editar ${name}`}
              onClick={() => onEdit(candidate)}
              icon={<Pencil className="h-4 w-4" />}
            />
          </Tooltip>
          <Tooltip
            label={isActive ? 'Desactivar candidato' : 'Activar candidato'}
            side="top"
          >
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${name}`}
              onClick={() => onToggleStatus(candidate)}
              icon={<Power className="h-4 w-4" />}
            />
          </Tooltip>
        </>
      )}
    </div>
  )
}

export function CandidatesTable() {
  const { user } = useAuth()
  const canManage = user?.role === USER_ROLES.ADMINISTRATOR
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    candidates,
    total,
    page,
    limit,
    isLoading,
    error,
    reload,
    filters,
    updateStudentCode,
    updateProgramCode,
    updateStatus,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useCandidates()
  const [manualModalOpen, setManualModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<CandidateFormMode>('create')
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(
    null,
  )
  const [statusTarget, setStatusTarget] = useState<Candidate | null>(null)

  const createRequested = canManage && searchParams.get('create') === '1'
  const modalOpen = manualModalOpen || createRequested

  const handleModalOpenChange = (open: boolean) => {
    setManualModalOpen(open)
    if (open || !createRequested) return
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('create')
        return next
      },
      { replace: true },
    )
  }

  const openCreateModal = () => {
    setModalMode('create')
    setEditingCandidate(null)
    setManualModalOpen(true)
  }

  const openEditModal = (candidate: Candidate) => {
    setModalMode('edit')
    setEditingCandidate(candidate)
    setManualModalOpen(true)
  }

  const columns: DataTableColumn<Candidate>[] = [
    {
      id: 'fullName',
      header: 'Nombre completo',
      cell: (candidate) => (
        <span className="font-medium text-neutral-900">
          {fullName(candidate)}
        </span>
      ),
    },
    { id: 'studentCode', header: 'Código' },
    { id: 'programCode', header: 'Código de programa' },
    { id: 'identificationNumber', header: 'Número de identificación' },
    {
      id: 'contacto',
      header: 'Contacto',
      align: 'start',
      cell: (candidate) => (
        <div className="flex flex-col">
          <span className="font-medium text-neutral-900">
            {candidate.email.trim() || '—'}
          </span>
          <span className="text-neutral-600 tabular-nums">
            {candidate.phone.trim() || '—'}
          </span>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Estado',
      cell: (candidate) => (
        <Badge variant={candidate.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {candidate.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Acciones',
      align: 'end',
      cell: (candidate) => (
        <RowActions
          candidate={candidate}
          canManage={canManage}
          onEdit={openEditModal}
          onToggleStatus={setStatusTarget}
        />
      ),
    },
  ]

  const filtersDefinition: DataTableFilter[] = [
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
      <DataTable<Candidate>
        columns={columns}
        rows={candidates}
        total={total}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        rowKey={(candidate) => candidate.id}
        isLoading={isLoading}
        error={error?.message ?? null}
        onRetry={reload}
        itemLabel="candidatos"
        filters={filtersDefinition}
        toolbarActions={
          canManage ? (
            <Tooltip label="Nuevo candidato">
              <Button
                size="sm"
                icon={<Plus className="h-4 w-4" />}
                onClick={openCreateModal}
              >
                Crear candidato
              </Button>
            </Tooltip>
          ) : undefined
        }
        empty={
          hasActiveFilters
            ? {
                title: 'No se encontraron candidatos',
                description:
                  'Ningún candidato coincide con los filtros actuales. Limpia los filtros para ver todos los resultados.',
                action: (
                  <Button size="sm" variant="secondary" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                ),
              }
            : {
                title: 'No hay candidatos registrados',
                description:
                  'Los candidatos se crean desde el módulo de administración con el botón "Crear candidato".',
              }
        }
      />
      {modalOpen && (
        <CandidateFormModal
          key={editingCandidate?.id ?? 'create'}
          open={modalOpen}
          onOpenChange={handleModalOpenChange}
          mode={modalMode}
          candidate={editingCandidate ?? undefined}
          onSuccess={reload}
        />
      )}
      {statusTarget && (
        <CandidateStatusConfirmDialog
          key={statusTarget.id}
          candidate={statusTarget}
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
