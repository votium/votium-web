import { useState } from 'react'
import { BarChart3, Pencil, UserCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Tooltip } from '@/shared/components/ui'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { routeTo } from '@/shared/utils/routes'
import {
  ELECTION_ELECTORAL_ROLL_TOOLTIP,
  ELECTION_LIFECYCLE_ACTIONS,
  ELECTION_RESULTS_TOOLTIP,
  type ElectionLifecycleAction,
} from '../election.constants'
import { ElectionLifecycleConfirmDialog } from './ElectionLifecycleConfirmDialog'
import type { ElectionDetail } from '../types'

type LifecycleKey = ElectionLifecycleAction['key']

interface ElectionDetailActionsProps {
  election: ElectionDetail
  /** Aplica la respuesta de la transición y re-sincroniza el historial. */
  onTransitionSuccess: (updated: ElectionDetail) => void
  /** El estado real cambió en el backend (409/404): recarga la vista. */
  onTransitionConflict: () => void
}

/**
 * Acciones de la vista de detalle. Las de gestión son exclusivas de
 * `ADMINISTRATOR`; `AUDITOR` solo ve "Ver resultados" (consulta).
 * El ciclo de vida abre un `ConfirmDialog` por acción; los controles sin
 * endpoint/ruta se renderizan con `aria-disabled` (sin `disabled` nativo)
 * para conservar la enfocabilidad del `Tooltip`.
 */
export function ElectionDetailActions({
  election,
  onTransitionSuccess,
  onTransitionConflict,
}: ElectionDetailActionsProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [pendingAction, setPendingAction] = useState<LifecycleKey | null>(null)
  const canManage = user?.role === USER_ROLES.ADMINISTRATOR
  const status = election.currentStatus
  const isEditable = status === 'PENDING' || status === 'CREATED'
  const showResults = status === 'CLOSED' || status === 'PUBLISHED'
  const name = election.name

  const lifecycleActions = canManage
    ? ELECTION_LIFECYCLE_ACTIONS.filter((action) =>
        action.statuses.includes(status),
      )
    : []

  if (!canManage && !showResults) return null

  return (
    <div
      role="group"
      aria-label="Acciones de la elección"
      className="flex flex-wrap gap-2"
    >
      {canManage && isEditable && (
        <Button
          size="sm"
          variant="secondary"
          icon={<Pencil className="h-4 w-4" />}
          aria-label={`Editar ${name}`}
          onClick={() =>
            navigate(
              routeTo(ROUTES.protected.management.electionEdit, {
                id: election.id,
              }),
            )
          }
        >
          Editar
        </Button>
      )}

      {lifecycleActions.map((action) => (
        <Button
          key={action.key}
          size="sm"
          variant="secondary"
          icon={<action.icon className="h-4 w-4" />}
          aria-label={`${action.label} ${name}`}
          onClick={() => setPendingAction(action.key)}
        >
          {action.label}
        </Button>
      ))}

      {pendingAction && (
        <ElectionLifecycleConfirmDialog
          key={pendingAction}
          election={election}
          action={pendingAction}
          open
          onOpenChange={(open) => {
            if (!open) setPendingAction(null)
          }}
          onSuccess={onTransitionSuccess}
          onConflict={onTransitionConflict}
        />
      )}

      {showResults && (
        <Tooltip label={ELECTION_RESULTS_TOOLTIP} side="top">
          <Button
            size="sm"
            variant="secondary"
            icon={<BarChart3 className="h-4 w-4" />}
            aria-label={`Ver resultados de ${name}`}
            aria-disabled="true"
            className="cursor-not-allowed opacity-60"
            onClick={() => {}}
          >
            Ver resultados
          </Button>
        </Tooltip>
      )}

      {canManage && (
        <Tooltip label={ELECTION_ELECTORAL_ROLL_TOOLTIP} side="top">
          <Button
            size="sm"
            variant="secondary"
            icon={<UserCheck className="h-4 w-4" />}
            aria-label={`Ver padrón de votantes de ${name}`}
            aria-disabled="true"
            className="cursor-not-allowed opacity-60"
            onClick={() => {}}
          >
            Ver padrón de votantes
          </Button>
        </Tooltip>
      )}
    </div>
  )
}

export type { ElectionDetailActionsProps }
