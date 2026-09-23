import { useId } from 'react'
import { Badge } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import { formatDate } from '@/shared/utils/formatters'
import type { ElectorDetail } from '../types'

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
        {value?.trim() ? value : '—'}
      </dd>
    </div>
  )
}

interface ElectorDetailCardProps {
  elector: ElectorDetail
}

export function ElectorDetailCard({ elector }: ElectorDetailCardProps) {
  const titleId = useId()
  const isActive = elector.status === 'ACTIVE'

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-lg border border-neutral-200 bg-white p-6"
    >
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Información del votante
      </h2>

      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <DetailField label="Nombres" value={elector.firstName} />
        <DetailField label="Apellidos" value={elector.lastName} />
        <DetailField
          label="Número de identificación"
          value={elector.identification}
          numeric
        />
        <DetailField
          label="Código de estudiante"
          value={elector.studentCode}
          numeric
        />
        <DetailField
          label="Código de programa"
          value={elector.programCode}
          numeric
        />
        <DetailField label="Correo" value={elector.email} />
        <div>
          <dt className="text-sm text-neutral-600">Estado</dt>
          <dd className="mt-1">
            <Badge variant={isActive ? 'success' : 'neutral'}>
              {isActive ? 'Activo' : 'Inactivo'}
            </Badge>
          </dd>
        </div>
        <DetailField
          label="Fecha de creación"
          value={formatDate(elector.createdAt)}
        />
        <DetailField
          label="Fecha de actualización"
          value={formatDate(elector.updatedAt)}
        />
      </dl>
    </section>
  )
}

export type { ElectorDetailCardProps }
