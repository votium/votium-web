import { Save, Trash2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Note,
  notify,
} from '@/shared/components/ui'
import type { DataTableColumn, DataTableFilter } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import type { Elector } from '@/modules/electors'
import {
  ELECTION_ROLL_PROTECTED_NOTE,
  ELECTION_ROLL_REMOVE_CONFIRMATION,
  ELECTION_ROLL_SELECTION_NOTE,
  ELECTORAL_ROLL_STATUS_FILTER_OPTIONS,
} from '../election.constants'
import { useWizardElectors } from '../hooks'
import type { useElectoralRollSelection } from '../hooks'
import { ElectoralRollImportResult } from './ElectoralRollImportResult'

function fullName(elector: Elector): string {
  return `${elector.firstName} ${elector.lastName}`.trim()
}

/** Mapeo `ApiError → mensaje` para el guardado y la baja (Tarea 145 §4). */
function rollErrorMessage(error: ApiError): string {
  if (error.status === 400) return error.rawMessage ?? error.message
  if (error.status === 403) return ERROR_MESSAGES.electionRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  if (error.status === 409) return ERROR_MESSAGES.electionInvalidState
  return error.message
}

interface ElectoralRollManualSelectionProps {
  disabled: boolean
  selection: ReturnType<typeof useElectoralRollSelection>
  /** Refresca el contador `registeredVoters` del paso tras guardar/quitar. */
  onRollChanged: () => void
}

/**
 * Selección manual del padrón electoral (Paso 3): listado paginado de
 * electores con selección persistente, protección de los ya registrados y
 * guardado vía `POST …/electoral-roll`.
 */
export function ElectoralRollManualSelection({
  disabled,
  selection,
  onRollChanged,
}: ElectoralRollManualSelectionProps) {
  const {
    electors,
    total,
    page,
    limit,
    setPage,
    setLimit,
    pageSizeOptions,
    isLoading: isLoadingElectors,
    error: listError,
    reload,
    filters,
    updateName,
    updateStudentCode,
    updateProgramCode,
    updateStatus,
    clearFilters,
    hasActiveFilters,
  } = useWizardElectors()

  const {
    registeredIds,
    isLoadingRegistered,
    registeredError,
    reloadRegistered,
    selectedKeys,
    selectedCount,
    pendingCount,
    handleSelectionChange,
    clearPending,
    pendingRemoval,
    clearPendingRemoval,
    confirmRemoveRegistered,
    isRemoving,
    mutationError,
    save,
    isSaving,
    saveError,
    clearSaveError,
    saveResult,
    clearSaveResult,
  } = selection

  const isRegistered = (elector: Elector) => registeredIds.has(elector.id)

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
      id: 'roll',
      header: 'Padrón',
      cell: (elector) =>
        isRegistered(elector) ? (
          <Badge variant="success">Ya en el padrón</Badge>
        ) : (
          <Badge variant="neutral">Disponible</Badge>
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
      options: ELECTORAL_ROLL_STATUS_FILTER_OPTIONS,
    },
  ]

  const handleSave = async () => {
    const ok = await save()
    if (!ok) return
    notify.success('Selección guardada en el padrón')
    onRollChanged()
  }

  const handleConfirmRemove = async () => {
    const ok = await confirmRemoveRegistered()
    if (!ok) return
    notify.success('Votante quitado del padrón')
    onRollChanged()
  }

  const isLoading = isLoadingElectors || isLoadingRegistered

  return (
    <div className="space-y-4">
      <Note variant="info">{ELECTION_ROLL_SELECTION_NOTE}</Note>

      <p
        role="status"
        aria-live="polite"
        className="text-sm font-medium text-neutral-700 tabular-nums"
      >
        {selectedCount.toLocaleString('es-ES')}{' '}
        {selectedCount === 1
          ? 'votante seleccionado'
          : 'votantes seleccionados'}
      </p>

      <Note variant="warning">{ELECTION_ROLL_PROTECTED_NOTE}</Note>

      {registeredError && (
        <Alert variant="error" title="No se pudo cargar el padrón registrado">
          <div className="space-y-2">
            <p>{registeredError.message}</p>
            <Button variant="secondary" onClick={reloadRegistered}>
              Reintentar
            </Button>
          </div>
        </Alert>
      )}

      {saveError && (
        <Alert
          variant="error"
          title="No se pudo guardar la selección"
          onDismiss={clearSaveError}
        >
          {rollErrorMessage(saveError)}
        </Alert>
      )}

      {saveResult && (
        <ElectoralRollImportResult
          result={saveResult}
          resultTitle="Selección guardada en el padrón"
          resultAriaLabel="Resultado del guardado de la selección"
          resetLabel="Seguir seleccionando"
          onReset={clearSaveResult}
        />
      )}

      {isLoadingRegistered && (
        <p role="status" className="sr-only">
          Cargando padrón registrado…
        </p>
      )}

      <DataTable<Elector>
        columns={columns}
        rows={electors}
        total={total}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        onPageSizeChange={setLimit}
        pageSizeOptions={pageSizeOptions}
        rowKey={(elector) => elector.id}
        isLoading={isLoading}
        error={listError?.message ?? null}
        onRetry={reload}
        itemLabel="votantes"
        filters={filtersDefinition}
        isRowSelectable={() => !disabled}
        selection={{
          selectedKeys,
          onSelectionChange: (keys) => handleSelectionChange(keys, electors),
        }}
        selectionLabel={(elector) => `Seleccionar a ${fullName(elector)}`}
        labels={{
          selectAllRows: 'Seleccionar todos los votantes de esta página',
        }}
        toolbarActions={
          <>
            <Button
              type="button"
              size="sm"
              icon={<Save className="h-4 w-4" aria-hidden="true" />}
              isLoading={isSaving}
              loadingText="Guardando…"
              disabled={disabled || pendingCount === 0 || isLoadingRegistered}
              onClick={() => void handleSave()}
            >
              Guardar selección
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
              disabled={
                disabled ||
                pendingCount === 0 ||
                isRemoving ||
                registeredError !== null
              }
              onClick={clearPending}
            >
              Quitar todos
            </Button>
          </>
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
                  'Crea los votantes en el módulo de votantes antes de incorporarlos al padrón.',
                icon: <Users aria-hidden="true" />,
                action: (
                  <Link to={ROUTES.protected.management.electors}>
                    <Button variant="primary">Ir a votantes</Button>
                  </Link>
                ),
              }
        }
      />

      <ConfirmDialog
        open={pendingRemoval !== null}
        onOpenChange={(open) => {
          // Si la operación falló el error se conserva: al cerrar el diálogo
          // queda visible el `mutationError` dentro del propio diálogo.
          if (open || isRemoving) return
          clearPendingRemoval()
        }}
        title={ELECTION_ROLL_REMOVE_CONFIRMATION.title}
        description={
          <div className="space-y-2">
            <p>
              {pendingRemoval
                ? `Se quitará a ${fullName(pendingRemoval)} del padrón de esta elección.`
                : ''}
            </p>
            <p>{ELECTION_ROLL_REMOVE_CONFIRMATION.description}</p>
            {mutationError && (
              <p role="alert" className="text-error-600 font-medium">
                {rollErrorMessage(mutationError)}
              </p>
            )}
          </div>
        }
        confirmLabel={ELECTION_ROLL_REMOVE_CONFIRMATION.confirmLabel}
        cancelLabel="Cancelar"
        destructive
        isLoading={isRemoving}
        loadingText={ELECTION_ROLL_REMOVE_CONFIRMATION.loadingText}
        onConfirm={() => void handleConfirmRemove()}
        size="sm"
      />
    </div>
  )
}

export type { ElectoralRollManualSelectionProps }
