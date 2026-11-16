import { useId } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, DataTable, Note } from '@/shared/components/ui'
import type { DataTableEmpty, DataTableFilter } from '@/shared/components/ui'
import type { ElectorElectionCategoryMeta } from '../election.constants'
import type {
  ElectorElectionCategoryState,
  ElectorElectionHistoryItem,
} from '../types'
import { ElectorElectionCard } from './ElectorElectionCard'

interface ElectorElectionCategoryPanelProps {
  category: ElectorElectionCategoryState
  meta: ElectorElectionCategoryMeta
  /** Filas de la página local actual. */
  items: ElectorElectionHistoryItem[]
  /** Total filtrado de la categoría. */
  total: number
  page: number
  totalPages: number
  limit: number
  filters: DataTableFilter[]
  hasActiveFilters: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (limit: number) => void
  onClearFilters: () => void
  onRetry: () => void
  errorMessage: string | null
  empty: DataTableEmpty
}

export function ElectorElectionCategoryPanel({
  category,
  meta,
  items,
  total,
  page,
  totalPages,
  limit,
  filters,
  hasActiveFilters,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
  onRetry,
  errorMessage,
  empty,
}: ElectorElectionCategoryPanelProps) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="space-y-1">
        <h2 id={headingId} className="text-xl font-semibold text-neutral-900">
          {meta.label}
        </h2>
        <p className="text-sm leading-relaxed text-neutral-600">
          {meta.description}
        </p>
      </div>

      {category.isPartial && category.items.length > 0 && (
        <Note variant="warning" title="Datos incompletos">
          Algunas elecciones no se pudieron cargar. Vuelve a intentarlo para
          completar esta categoría.
        </Note>
      )}

      <DataTable<ElectorElectionHistoryItem>
        rows={items}
        total={total}
        totalPages={totalPages}
        page={page}
        pageSize={limit}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        rowKey={(election) => election.id}
        isLoading={category.isLoading}
        error={errorMessage}
        onRetry={onRetry}
        itemLabel="elecciones"
        className="!rounded-none !border-0 !bg-transparent"
        cardGridClassName="grid-cols-1"
        labels={{
          tableLabel: meta.label,
          loading: `Cargando ${meta.label.toLowerCase()}…`,
        }}
        filters={filters}
        toolbarActions={
          hasActiveFilters ? (
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={onClearFilters}
            >
              Limpiar filtros
            </Button>
          ) : undefined
        }
        renderCard={(election) => (
          <ElectorElectionCard election={election} category={category.key} />
        )}
        empty={empty}
      />
    </section>
  )
}

export type { ElectorElectionCategoryPanelProps }
