import { useId } from 'react'
import { Badge } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import type { CandidateDetail } from '../types'

interface DetailFieldProps {
  label: string
  value: string
  numeric?: boolean
}

function DetailField({ label, value, numeric }: DetailFieldProps) {
  return (
    <div>
      <dt className="text-sm text-neutral-600">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-medium text-neutral-900',
          numeric && 'tabular-nums',
        )}
      >
        {value.trim() ? value : '—'}
      </dd>
    </div>
  )
}

interface CandidateDetailCardProps {
  candidate: CandidateDetail
}

export function CandidateDetailCard({ candidate }: CandidateDetailCardProps) {
  const titleId = useId()
  const isActive = candidate.status === 'ACTIVE'

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-lg border border-neutral-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
          Información del candidato
        </h2>
        {candidate.isCurrentlyActive && (
          <Badge variant="accent" dot>
            En una elección activa
          </Badge>
        )}
      </div>

      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <DetailField label="Nombres" value={candidate.firstName} />
        <DetailField label="Apellidos" value={candidate.lastName} />
        <DetailField
          label="Código de estudiante"
          value={candidate.studentCode}
          numeric
        />
        <DetailField
          label="Código de programa"
          value={candidate.programCode}
          numeric
        />
        <DetailField
          label="Número de identificación"
          value={candidate.identificationNumber}
          numeric
        />
        <div>
          <dt className="text-sm text-neutral-600">Estado</dt>
          <dd className="mt-1">
            <Badge variant={isActive ? 'success' : 'neutral'}>
              {isActive ? 'Activo' : 'Inactivo'}
            </Badge>
          </dd>
        </div>
      </dl>

      <div className="mt-6 border-t border-neutral-200 pt-5">
        <h3 className="text-base font-semibold text-neutral-900">Contacto</h3>
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <DetailField label="Correo electrónico" value={candidate.email} />
          <DetailField label="Teléfono" value={candidate.phone} numeric />
        </dl>
      </div>

      <div className="mt-6 border-t border-neutral-200 pt-5">
        <h3 className="text-base font-semibold text-neutral-900">
          Acompañante
        </h3>
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <DetailField
            label="Nombres del acompañante"
            value={candidate.companionFirstName}
          />
          <DetailField
            label="Apellidos del acompañante"
            value={candidate.companionLastName}
          />
          <DetailField
            label="Código de estudiante del acompañante"
            value={candidate.companionStudentCode}
            numeric
          />
          <DetailField
            label="Código de programa del acompañante"
            value={candidate.companionProgramCode}
            numeric
          />
          <DetailField
            label="Número de identificación del acompañante"
            value={candidate.companionIdentification}
            numeric
          />
        </dl>
      </div>
    </section>
  )
}

export type { CandidateDetailCardProps }
