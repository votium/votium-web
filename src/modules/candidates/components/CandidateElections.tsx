import { useId } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Badge, DataTable } from '@/shared/components/ui'
import type { BadgeVariant, DataTableColumn } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { routeTo } from '@/shared/utils/routes'
import type { CandidateElection } from '../types'

const ELECTION_STATUS_META: Record<
  string,
  { variant: BadgeVariant; label: string }
> = {
  ACTIVE: { variant: 'accent', label: 'Activa' },
  CREATED: { variant: 'info', label: 'Borrador' },
  PENDING: { variant: 'warning', label: 'Pendiente' },
  CLOSED: { variant: 'neutral', label: 'Finalizada' },
  PUBLISHED: { variant: 'success', label: 'Publicada' },
}

function electionStatusMeta(status: string): {
  variant: BadgeVariant
  label: string
} {
  return ELECTION_STATUS_META[status] ?? { variant: 'neutral', label: status }
}

interface CandidateElectionsProps {
  elections: CandidateElection[]
}

export function CandidateElections({ elections }: CandidateElectionsProps) {
  const titleId = useId()

  const columns: DataTableColumn<CandidateElection>[] = [
    {
      id: 'name',
      header: 'Elección',
      cell: (election) => (
        <Link
          to={routeTo(ROUTES.protected.management.electionShow, {
            id: election.id,
          })}
          className="focus-visible:ring-primary-500 text-primary-700 inline-flex items-center gap-1.5 font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          {election.name}
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      ),
    },
    {
      id: 'status',
      header: 'Estado',
      cell: (election) => {
        const meta = electionStatusMeta(election.status)
        return (
          <Badge variant={meta.variant} dot={election.status === 'ACTIVE'}>
            {meta.label}
          </Badge>
        )
      },
    },
  ]

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="text-lg font-semibold text-neutral-900">
        Historial de elecciones
      </h2>
      <DataTable<CandidateElection>
        columns={columns}
        rows={elections}
        total={elections.length}
        page={1}
        pageSize={Math.max(elections.length, 1)}
        onPageChange={() => {}}
        hidePagination
        rowKey={(election) => election.id}
        rowClassName={(election) =>
          election.status === 'ACTIVE' ? 'bg-accent-50' : undefined
        }
        itemLabel="elecciones"
        empty={{
          title: 'El candidato no participa en elecciones',
          description:
            'Aún no está vinculado a ninguna elección ni ha participado en procesos anteriores.',
        }}
      />
    </section>
  )
}

export type { CandidateElectionsProps }
