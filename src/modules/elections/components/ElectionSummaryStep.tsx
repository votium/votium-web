import { useId } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Note,
  Skeleton,
} from '@/shared/components/ui'
import { formatDateTime } from '@/shared/utils/formatters'
import { useElectionSummary } from '../hooks'
import type { ElectionBasicInfoFormData } from '../schemas'

/** `YYYY-MM-DD` + `HH:mm`/`HH:mm:ss` → fecha/hora local (sin desfase horario). */
function localDateTime(date: string, time: string): string {
  return formatDateTime(new Date(`${date}T${time}`))
}

function SummarySectionSkeleton() {
  return (
    <div role="status" className="space-y-2">
      <p className="sr-only">Cargando sección del resumen…</p>
      <Skeleton className="h-4 w-1/3" variant="text" />
      <Skeleton className="h-4 w-2/3" variant="text" />
      <Skeleton className="h-4 w-1/2" variant="text" />
    </div>
  )
}

function SummaryField({
  label,
  value,
  numeric,
}: {
  label: string
  value: string
  numeric?: boolean
}) {
  return (
    <div>
      <dt className="text-sm text-neutral-600">{label}</dt>
      <dd
        className={
          numeric
            ? 'mt-0.5 text-sm font-medium break-words text-neutral-900 tabular-nums'
            : 'mt-0.5 text-sm font-medium break-words text-neutral-900'
        }
      >
        {value.trim() ? value : '—'}
      </dd>
    </div>
  )
}

interface SectionCardProps {
  titleId: string
  title: string
  description: string
  onEdit: () => void
  disabled: boolean
  children: React.ReactNode
}

function SectionCard({
  titleId,
  title,
  description,
  onEdit,
  disabled,
  children,
}: SectionCardProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div className="min-w-0 space-y-1">
          <CardTitle id={titleId}>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={onEdit}
        >
          Editar
        </Button>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

interface ElectionSummaryStepProps {
  electionId: string
  basicInfo: ElectionBasicInfoFormData
  onEditStep: (step: number) => void
}

export function ElectionSummaryStep({
  electionId,
  basicInfo,
  onEditStep,
}: ElectionSummaryStepProps) {
  const basicInfoTitleId = useId()
  const candidaciesTitleId = useId()
  const rollTitleId = useId()
  const {
    candidacies,
    candidaciesTotal,
    candidaciesError,
    roll,
    rollError,
    isLoading,
    reload,
  } = useElectionSummary(electionId)

  return (
    <div className="space-y-4">
      <SectionCard
        titleId={basicInfoTitleId}
        title="Información básica"
        description="Nombre, período de votación y configuración del voto."
        onEdit={() => onEditStep(0)}
        disabled={false}
      >
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <SummaryField label="Nombre" value={basicInfo.name} />
          <SummaryField
            label="Voto en blanco"
            value={basicInfo.blankVoteEnabled ? 'Sí' : 'No'}
          />
          <SummaryField label="Descripción" value={basicInfo.description} />
          <SummaryField
            label="Inicio"
            value={localDateTime(basicInfo.startDate, basicInfo.startTime)}
            numeric
          />
          <SummaryField
            label="Fin"
            value={localDateTime(basicInfo.endDate, basicInfo.endTime)}
            numeric
          />
        </dl>
      </SectionCard>

      <SectionCard
        titleId={candidaciesTitleId}
        title="Candidaturas"
        description="Candidaturas configuradas en la elección."
        onEdit={() => onEditStep(1)}
        disabled={false}
      >
        {isLoading ? (
          <SummarySectionSkeleton />
        ) : candidaciesError ? (
          <div className="space-y-3">
            <Alert
              variant="error"
              title="No se pudieron cargar las candidaturas"
            >
              Inténtalo de nuevo. Si el problema persiste, vuelve al paso y
              re-agrega las candidaturas.
            </Alert>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={reload}
            >
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-neutral-700">
              <span className="font-semibold text-neutral-900 tabular-nums">
                {candidaciesTotal}
              </span>{' '}
              {candidaciesTotal === 1
                ? 'candidatura agregada'
                : 'candidaturas agregadas'}
            </p>
            {candidacies.length === 0 ? (
              <Note variant="warning">
                Agrega al menos una candidatura antes de finalizar.
              </Note>
            ) : (
              <ul className="max-h-64 space-y-1.5 overflow-y-auto text-sm text-neutral-800">
                {candidacies.map((candidacy) => (
                  <li
                    key={candidacy.id}
                    className="flex items-baseline gap-2 rounded-md border border-neutral-100 bg-neutral-50 px-3 py-2"
                  >
                    <span className="text-neutral-500 tabular-nums">
                      {candidacy.positionNumber}.
                    </span>
                    <span className="min-w-0 break-words">
                      {candidacy.candidate.firstName}{' '}
                      {candidacy.candidate.lastName}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {candidaciesTotal > candidacies.length && (
              <p className="text-sm text-neutral-600">
                Mostrando las primeras {candidacies.length} de{' '}
                <span className="tabular-nums">{candidaciesTotal}</span>.
              </p>
            )}
          </div>
        )}
      </SectionCard>

      <SectionCard
        titleId={rollTitleId}
        title="Padrón electoral"
        description="Votantes habilitados para participar."
        onEdit={() => onEditStep(2)}
        disabled={false}
      >
        {isLoading ? (
          <SummarySectionSkeleton />
        ) : rollError ? (
          <div className="space-y-3">
            <Alert
              variant="error"
              title="No se pudo cargar el padrón electoral"
            >
              Inténtalo de nuevo. Si el problema persiste, vuelve al paso 3 y
              re-importa el archivo.
            </Alert>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={reload}
            >
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-neutral-700">
              <span className="font-semibold text-neutral-900 tabular-nums">
                {roll?.registeredVoters ?? 0}
              </span>{' '}
              {(roll?.registeredVoters ?? 0) === 1
                ? 'votante registrado'
                : 'votantes registrados'}
            </p>
            {(roll?.registeredVoters ?? 0) === 0 && (
              <Note variant="warning">
                Importa el padrón electoral antes de finalizar.
              </Note>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  )
}

export type { ElectionSummaryStepProps }
