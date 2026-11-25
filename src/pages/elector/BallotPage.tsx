import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import { Button, Spinner } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { usePage } from '@/shared/hooks/usePage'
import { formatDateTime } from '@/shared/utils/formatters'
import { useBallot } from '../../modules/voting/hooks/useBallot'
import { useSignatureStatus } from '../../modules/voting/hooks/useSignatureStatus'
import { useVote } from '../../modules/voting/hooks/useVote'
import { loadSession } from '../../modules/voting/lib/vote-storage'
import { hasPendingReport } from '../../modules/voting/lib/report-scheduler'
import { useVoteFlowStore } from '../../modules/voting/stores/useVoteFlowStore'
import {
  BallotSelection,
  VoteConfirmationDialog,
  VoteNavigationBlockedDialog,
  VoteProcessing,
  VoteStateCard,
  VoteSuccess,
} from '../../modules/voting/components'

const historyLinkClasses =
  'focus-visible:ring-ring focus-visible:ring-offset-ring-offset inline-flex h-11 items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'

function HistoryAction() {
  return (
    <Link to={ROUTES.protected.elector.history} className={historyLinkClasses}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Volver a mis elecciones
    </Link>
  )
}

function retryAt(value?: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : formatDateTime(date)
}

export function BallotPage() {
  const { electionId = '' } = useParams()
  const { user } = useAuth()
  const { ballot, error: ballotError } = useBallot(electionId)
  const status = useSignatureStatus(electionId)
  const { vote, step, busy, error, receipt, attempted } = useVote(electionId)
  const [selected, setSelected] = useState<string | null>(null)
  const [confirmationOpen, setConfirmationOpen] = useState(false)
  const setPhase = useVoteFlowStore((s) => s.setPhase)
  const resetPhase = useVoteFlowStore((s) => s.reset)
  const blocker = useBlocker(busy)

  usePage(ballot ? `Votar en ${ballot.name}` : 'Votación')

  useLayoutEffect(() => {
    if (busy) setPhase('processing')
    else if (attempted) setPhase('finished')
    else setPhase('idle')
  }, [busy, attempted, setPhase])

  useLayoutEffect(() => () => resetPhase(), [resetPhase])

  useEffect(() => {
    if (!busy && blocker.state === 'blocked') blocker.reset()
  }, [busy, blocker])

  const selectedCandidate =
    ballot?.candidates.find(
      (candidate) => candidate.candidateId === selected,
    ) ?? null
  const activeStep = step !== 'IDLE' && step !== 'DONE' ? step : null

  if (ballotError) {
    return (
      <VoteStateCard
        variant="error"
        icon={<AlertCircle />}
        title="No pudimos cargar la votación"
        description="Revisa tu conexión y recarga la página para intentarlo de nuevo."
        focusOnMount
      />
    )
  }

  if (!ballot || (!status.data && !status.error)) {
    return (
      <VoteStateCard
        icon={<Spinner size="md" />}
        title="Cargando votación"
        description="Estamos preparando la información de esta elección."
      />
    )
  }

  if (status.error) {
    return (
      <VoteStateCard
        variant="error"
        icon={<ShieldAlert />}
        title="No pudimos verificar tu participación"
        description="No fue posible comprobar si puedes votar. Inténtalo de nuevo."
        focusOnMount
        action={
          <Button variant="secondary" onClick={() => void status.refresh()}>
            Reintentar
          </Button>
        }
      />
    )
  }

  if (receipt) {
    return <VoteSuccess electionName={ballot.name} txId={receipt.txId} />
  }

  const state = status.data!.state
  const resumable = loadSession(user?.id ?? '', electionId) !== null

  if (busy) {
    return (
      <>
        <VoteProcessing step={activeStep ?? 'PREPARING'} />
        <VoteNavigationBlockedDialog
          open={blocker.state === 'blocked'}
          step={activeStep}
        />
      </>
    )
  }

  if (state === 'NOT_ELIGIBLE') {
    return (
      <VoteStateCard
        variant="warning"
        icon={<Ban />}
        title="No estás habilitado para esta elección"
        description="Tu participación no está incluida en el padrón de este proceso."
        focusOnMount
        action={<HistoryAction />}
      />
    )
  }

  if (state === 'ELECTION_NOT_ACTIVE') {
    return (
      <VoteStateCard
        variant="info"
        icon={<Clock />}
        title="La votación no está disponible"
        description="Este proceso electoral no está abierto para recibir votos."
        focusOnMount
        action={<HistoryAction />}
      />
    )
  }

  if (state === 'ALREADY_VOTED' || state === 'VOTE_REPORTED') {
    return (
      <VoteStateCard
        variant="success"
        icon={<CheckCircle2 />}
        title="Tu participación ya está registrada"
        description="Ya registraste tu voto en esta elección."
        focusOnMount
        action={<HistoryAction />}
      />
    )
  }

  if (state === 'TOKEN_PENDING') {
    const time = retryAt(status.data!.retryAfter)
    return (
      <VoteStateCard
        variant="info"
        icon={<Clock />}
        title="Hay una solicitud en curso"
        description={
          time
            ? `Intenta de nuevo a las ${time}.`
            : 'Intenta de nuevo en unos minutos.'
        }
        focusOnMount
        action={<HistoryAction />}
      />
    )
  }

  if (state === 'SIGNATURE_DELIVERED' && !resumable) {
    if (hasPendingReport(user?.id ?? '', electionId)) {
      return (
        <VoteStateCard
          variant="success"
          icon={<CheckCircle2 />}
          title="Estamos confirmando tu participación"
          description="Tu voto ya fue emitido. Estamos terminando de registrar tu participación."
          focusOnMount
          action={<HistoryAction />}
        />
      )
    }

    return (
      <VoteStateCard
        variant="info"
        icon={<ShieldAlert />}
        title="Tu papeleta ya fue emitida"
        description="La papeleta se emitió desde otra sesión. Contacta al administrador si necesitas ayuda."
        focusOnMount
        action={<HistoryAction />}
      />
    )
  }

  return (
    <>
      <div className="flex min-h-[calc(100svh-7rem)] flex-col">
        <div className="my-auto w-full">
          <BallotSelection
            candidates={ballot.candidates}
            selected={selected}
            disabled={busy}
            resumable={resumable}
            error={error}
            onSelect={setSelected}
            onContinue={() => {
              if (selected) setConfirmationOpen(true)
            }}
          />
        </div>
      </div>

      <VoteConfirmationDialog
        open={confirmationOpen}
        onOpenChange={setConfirmationOpen}
        electionName={ballot.name}
        candidate={selectedCandidate}
        busy={busy}
        onConfirm={() => {
          setConfirmationOpen(false)
          if (selected) void vote(selected)
        }}
      />

      <VoteNavigationBlockedDialog
        open={blocker.state === 'blocked'}
        step={activeStep}
      />
    </>
  )
}
