import { Check, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Candidate } from '@/modules/candidates'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterInput,
  Input,
  Note,
  notify,
  Pagination,
  Skeleton,
} from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import { useElectionCandidacies, useWizardCandidates } from '../hooks'
import type { ElectionCandidacy } from '../types'

interface ElectionCandidaciesStepProps {
  electionId: string
  /** Elección distinta de `PENDING`: bloquea altas y bajas. */
  disabled?: boolean
  /** Candidaturas ya conocidas (reanudación): evita repetir el `GET`. */
  initialCandidacies?: ElectionCandidacy[]
}

type PendingAction = {
  type: 'add' | 'remove'
  candidate: Candidate
  candidacyId?: string
}

function candidacyErrorMessage(
  error: ApiError,
  action: PendingAction['type'],
): string {
  if (error.status === 400) return ERROR_MESSAGES.candidacyInvalidData
  if (error.status === 403) return ERROR_MESSAGES.candidacyRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.candidacyNotFound
  if (error.status === 409) {
    return action === 'add'
      ? ERROR_MESSAGES.candidacyConflict
      : ERROR_MESSAGES.candidacyDeleteConflict
  }
  return error.message
}

function fullName(candidate: Candidate): string {
  return `${candidate.firstName} ${candidate.lastName}`
}

export function ElectionCandidaciesStep({
  electionId,
  disabled = false,
  initialCandidacies,
}: ElectionCandidaciesStepProps) {
  const {
    candidates,
    total,
    totalPages,
    page,
    setPage,
    isLoading: isLoadingList,
    error: listError,
    reload,
    filters,
    updateName,
    updateStudentCode,
    clearFilters,
    hasActiveFilters,
  } = useWizardCandidates()

  const {
    candidacies,
    isLoading: isLoadingCandidacies,
    error: candidaciesError,
    mutationError,
    clearMutationError,
    addCandidacy,
    removeCandidacy,
    reload: reloadCandidacies,
  } = useElectionCandidacies(electionId, initialCandidacies)

  const [pending, setPending] = useState<PendingAction | null>(null)
  const [lastAction, setLastAction] = useState<PendingAction['type']>('add')
  const [isMutating, setIsMutating] = useState(false)

  const candidacyIdByCandidate = new Map(
    candidacies.map((candidacy) => [candidacy.candidateId, candidacy.id]),
  )

  function openAction(action: PendingAction) {
    clearMutationError()
    setLastAction(action.type)
    setPending(action)
  }

  async function handleConfirm() {
    if (!pending) return
    setIsMutating(true)
    const ok =
      pending.type === 'add'
        ? await addCandidacy(pending.candidate.id)
        : await removeCandidacy(pending.candidacyId ?? '')
    setIsMutating(false)
    if (ok) {
      notify.success(
        pending.type === 'add'
          ? `Candidato agregado: ${fullName(pending.candidate)}`
          : `Candidatura quitada: ${fullName(pending.candidate)}`,
      )
      setPending(null)
    }
  }

  const isLoading = isLoadingList || isLoadingCandidacies
  const showGlobalEmpty =
    !isLoading &&
    !listError &&
    !candidaciesError &&
    candidates.length === 0 &&
    total === 0 &&
    !hasActiveFilters

  return (
    <div className="space-y-4">
      <Note variant="info">
        Solo puedes agregar candidatos creados previamente en el módulo de
        administración de candidatos.
      </Note>

      {listError && (
        <Alert variant="error" title="No se pudo cargar los candidatos">
          <div className="space-y-2">
            <p>{listError.message}</p>
            <Button variant="secondary" onClick={reload}>
              Reintentar
            </Button>
          </div>
        </Alert>
      )}

      {candidaciesError && (
        <Alert
          variant="error"
          title="No se pudieron cargar las candidaturas de la elección"
        >
          <div className="space-y-2">
            <p>{candidaciesError.message}</p>
            <Button variant="secondary" onClick={reloadCandidacies}>
              Reintentar
            </Button>
          </div>
        </Alert>
      )}

      {mutationError && !pending && (
        <Alert
          variant="error"
          title="No se pudo completar la operación"
          onDismiss={clearMutationError}
        >
          {candidacyErrorMessage(mutationError, lastAction)}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FilterInput
          id="candidacies-name-filter"
          label="Buscar por nombre"
          placeholder="Buscar por nombre"
          value={filters.name}
          onChange={(event) => updateName(event.target.value)}
        />
        <Input
          id="candidacies-code-filter"
          label="Código de estudiante"
          hideLabel
          placeholder="Código de estudiante"
          value={filters.studentCode}
          onChange={(event) => updateStudentCode(event.target.value)}
        />
      </div>

      <p
        role="status"
        aria-live="polite"
        className="text-sm font-medium text-neutral-700 tabular-nums"
      >
        {candidacies.length === 1
          ? '1 candidato agregado'
          : `${candidacies.length} candidatos agregados`}
      </p>

      {isLoading && (
        <div role="status" aria-live="polite" className="space-y-3">
          <p className="sr-only">Cargando candidatos…</p>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="rect" height={72} />
          ))}
        </div>
      )}

      {!isLoading && showGlobalEmpty && (
        <EmptyState
          title="No hay candidatos activos"
          description="Antes de continuar, crea los candidatos en el módulo de administración de candidatos."
          action={
            <Link to={ROUTES.protected.management.candidates}>
              <Button variant="primary">Ir a candidatos</Button>
            </Link>
          }
        />
      )}

      {!isLoading && !showGlobalEmpty && candidates.length === 0 && (
        <EmptyState
          title="Sin resultados"
          description="No hay candidatos activos que coincidan con los filtros."
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      )}

      {!isLoading && candidates.length > 0 && (
        <>
          <ul className="space-y-3">
            {candidates.map((candidate) => {
              const candidacyId = candidacyIdByCandidate.get(candidate.id)
              const isAttached = candidacyId !== undefined
              return (
                <li
                  key={candidate.id}
                  className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900">
                      {fullName(candidate)}
                    </p>
                    <p className="text-sm text-neutral-600">
                      Código de estudiante: {candidate.studentCode}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {isAttached && (
                      <Badge
                        variant="success"
                        size="sm"
                        icon={
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        Agregado
                      </Badge>
                    )}
                    {isAttached ? (
                      <Button
                        variant="destructive"
                        icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                        disabled={disabled || isMutating}
                        onClick={() =>
                          openAction({ type: 'remove', candidate, candidacyId })
                        }
                      >
                        Quitar
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                        disabled={disabled || isMutating}
                        onClick={() => openAction({ type: 'add', candidate })}
                      >
                        Agregar
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
              disabled={isLoading}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          // Si la operación falló el error se conserva: al cerrar el diálogo
          // queda visible en el `Alert` del paso.
          if (open || isMutating) return
          setPending(null)
        }}
        title={
          pending?.type === 'remove' ? 'Quitar candidato' : 'Agregar candidato'
        }
        description={
          <div className="space-y-2">
            <p>
              {pending
                ? `${pending.type === 'remove' ? 'Se quitará a' : 'Se agregará a'} ${fullName(pending.candidate)} ${pending.type === 'remove' ? 'de esta elección.' : 'a esta elección.'}`
                : ''}
            </p>
            {mutationError && pending && (
              <p role="alert" className="text-error-600 font-medium">
                {candidacyErrorMessage(mutationError, pending.type)}
              </p>
            )}
          </div>
        }
        confirmLabel={pending?.type === 'remove' ? 'Quitar' : 'Agregar'}
        cancelLabel="Cancelar"
        destructive={pending?.type === 'remove'}
        isLoading={isMutating}
        loadingText={pending?.type === 'remove' ? 'Quitando…' : 'Agregando…'}
        onConfirm={handleConfirm}
        size="sm"
      />
    </div>
  )
}
