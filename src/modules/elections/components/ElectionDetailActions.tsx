import { useState } from 'react'
import { BarChart3, FileBarChart, Pencil, UserCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/shared/components/ui'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { routeTo } from '@/shared/utils/routes'
import {
  ELECTION_LIFECYCLE_ACTIONS,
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
 * `ADMINISTRATOR`; `AUDITOR` solo ve "Ver resultados" y "Ver reportes"
 * (consulta).
 * El ciclo de vida abre un `ConfirmDialog` por acción.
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
  const canViewReports = canManage || user?.role === USER_ROLES.AUDITOR
  const status = election.currentStatus
  const isEditable = status === 'PENDING'
  const showResults = status === 'PUBLISHED'
  const name = election.name

  const lifecycleActions = canManage
    ? ELECTION_LIFECYCLE_ACTIONS.filter((action) =>
        action.statuses.includes(status),
      )
    : []

  if (!canViewReports && !showResults) return null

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
        <Button
          size="sm"
          variant="secondary"
          icon={<BarChart3 className="h-4 w-4" />}
          aria-label={`Ver resultados de ${name}`}
          onClick={() =>
            navigate(
              routeTo(ROUTES.protected.management.electionResults, {
                id: election.id,
              }),
            )
          }
        >
          Ver resultados
        </Button>
      )}

      {canViewReports && (
        <Button
          size="sm"
          variant="secondary"
          icon={<FileBarChart className="h-4 w-4" />}
          aria-label={`Ver reportes de ${name}`}
          onClick={() =>
            navigate(
              routeTo(ROUTES.protected.management.electionReports, {
                id: election.id,
              }),
            )
          }
        >
          Ver reportes
        </Button>
      )}

      {canManage && (
        <Button
          size="sm"
          variant="secondary"
          icon={<UserCheck className="h-4 w-4" />}
          aria-label={`Ver padrón de votantes de ${name}`}
          onClick={() =>
            navigate(
              routeTo(ROUTES.protected.management.electionElectoralRoll, {
                id: election.id,
              }),
            )
          }
        >
          Ver padrón de votantes
        </Button>
      )}
    </div>
  )
}

export type { ElectionDetailActionsProps }
