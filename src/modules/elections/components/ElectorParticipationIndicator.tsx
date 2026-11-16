import { AlertCircle, CheckCircle2, Clock, Vote } from 'lucide-react'
import { Badge } from '@/shared/components/ui'
import type { BadgeVariant } from '@/shared/components/ui'
import type { ElectorElectionHistoryItem } from '../types'

type ElectorParticipationState =
  'voted' | 'pending' | 'not-started' | 'not-voted' | 'unknown'

interface ParticipationMeta {
  label: string
  variant: BadgeVariant
  icon: typeof CheckCircle2
}

const PARTICIPATION_META: Record<ElectorParticipationState, ParticipationMeta> =
  {
    voted: {
      label: 'Participación registrada',
      variant: 'success',
      icon: CheckCircle2,
    },
    pending: {
      label: 'Pendiente de votar',
      variant: 'accent',
      icon: Vote,
    },
    'not-started': {
      label: 'Aún no inicia',
      variant: 'info',
      icon: Clock,
    },
    'not-voted': {
      label: 'No participaste',
      variant: 'neutral',
      icon: Clock,
    },
    unknown: {
      label: 'Participación no confirmada',
      variant: 'warning',
      icon: AlertCircle,
    },
  }

function resolveElectorParticipationState(
  election: ElectorElectionHistoryItem,
): ElectorParticipationState {
  if (election.hasVoted) return 'voted'
  if (election.currentStatus === 'ACTIVE') return 'pending'
  if (election.currentStatus === 'CREATED') return 'not-started'
  if (
    election.currentStatus === 'CLOSED' ||
    election.currentStatus === 'PUBLISHED'
  ) {
    return 'not-voted'
  }
  return 'unknown'
}

interface ElectorParticipationIndicatorProps {
  election: ElectorElectionHistoryItem
  className?: string
}

/** Indicador de participación separado del badge de estado de la elección. */
export function ElectorParticipationIndicator({
  election,
  className,
}: ElectorParticipationIndicatorProps) {
  const state = resolveElectorParticipationState(election)
  const meta = PARTICIPATION_META[state]
  const Icon = meta.icon

  return (
    <Badge
      variant={meta.variant}
      icon={<Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      className={className}
    >
      {meta.label}
    </Badge>
  )
}

export type { ElectorParticipationIndicatorProps }
