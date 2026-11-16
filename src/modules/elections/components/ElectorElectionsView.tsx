import { useEffect, useId, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import {
  Alert,
  Button,
  EmptyState,
  Note,
  TabPanel,
} from '@/shared/components/ui'
import type { DataTableEmpty, DataTableFilter } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import type { ApiError } from '@/shared/types/api.types'
import {
  ELECTOR_ELECTION_CATEGORY_KEYS,
  ELECTOR_ELECTION_CATEGORY_META,
} from '../election.constants'
import {
  filterElectorElections,
  isElectorElectionCategoryKey,
} from '../lib/elector-elections'
import { PAGE_SIZE_OPTIONS, useElectorElectionsOverview } from '../hooks'
import type {
  ElectorElectionCategoryKey,
  ElectorElectionsFilters,
} from '../types'
import { ElectorElectionCategoryPanel } from './ElectorElectionCategoryPanel'
import { ElectorElectionTabs } from './ElectorElectionTabs'
import type { ElectorElectionTabItem } from './ElectorElectionTabs'

const FILTER_DEBOUNCE_MS = 300
const DEFAULT_TAB: ElectorElectionCategoryKey = 'available'
const DEFAULT_LIMIT = 10

const INITIAL_FILTERS: ElectorElectionsFilters = {
  electionCode: '',
  startDate: '',
  endDate: '',
}

const secondaryActionLinkClasses =
  'focus-visible:ring-ring inline-flex h-9 items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'

function parsePositiveInt(raw: string | null, fallback: number): number {
  const value = Number.parseInt(raw ?? '', 10)
  return Number.isFinite(value) && value >= 1 ? value : fallback
}

function parseLimit(raw: string | null): number {
  const value = Number.parseInt(raw ?? '', 10)
  return PAGE_SIZE_OPTIONS.includes(value) ? value : DEFAULT_LIMIT
}

function sameFilters(
  a: ElectorElectionsFilters,
  b: ElectorElectionsFilters,
): boolean {
  return (
    a.electionCode === b.electionCode &&
    a.startDate === b.startDate &&
    a.endDate === b.endDate
  )
}

function categoryErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electorInvalidIdFormat
  if (error.status === 403) return ERROR_MESSAGES.forbidden
  if (error.status === 404) return ERROR_MESSAGES.electorNotFound
  return error.message
}

interface ElectorElectionsViewProps {
  electorId: string
}

/**
 * Vista de elecciones del votante organizada por participación, disponibilidad
 * y finalización. Clasifica localmente una instantánea deduplicada del endpoint
 * existente.
 */
export function ElectorElectionsView({ electorId }: ElectorElectionsViewProps) {
  const tabsId = useId()
  const titleId = useId()
  const panelId = `${tabsId}-panel`
  const [searchParams, setSearchParams] = useSearchParams()

  const tabParam = searchParams.get('tab')
  const activeTab: ElectorElectionCategoryKey = isElectorElectionCategoryKey(
    tabParam,
  )
    ? tabParam
    : DEFAULT_TAB
  const page = parsePositiveInt(searchParams.get('page'), 1)
  const limit = parseLimit(searchParams.get('limit'))

  const [filters, setFilters] =
    useState<ElectorElectionsFilters>(INITIAL_FILTERS)
  const [debouncedFilters, setDebouncedFilters] =
    useState<ElectorElectionsFilters>(INITIAL_FILTERS)

  const {
    categories,
    unclassified,
    totalElections,
    isPartial,
    hasAnySuccess,
    isInitialLoading,
    isRefreshing,
    hasLoaded,
    reload,
  } = useElectorElectionsOverview(electorId)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedFilters(filters)
    }, FILTER_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [filters])

  const setActiveTab = (value: string) => {
    if (!isElectorElectionCategoryKey(value)) return
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('tab', value)
      next.set('page', '1')
      return next
    })
  }

  const setPage = (nextPage: number) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('page', String(nextPage))
      return next
    })
  }

  const setPageSize = (nextLimit: number) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('limit', String(nextLimit))
      next.set('page', '1')
      return next
    })
  }

  const updateFilter = (
    field: keyof ElectorElectionsFilters,
    value: string,
  ) => {
    setFilters((current) => ({ ...current, [field]: value }))
    setPage(1)
  }

  const clearFilters = () => {
    setFilters(INITIAL_FILTERS)
    setDebouncedFilters(INITIAL_FILTERS)
    setPage(1)
  }

  const activeCategory = categories[activeTab]
  const activeMeta = ELECTOR_ELECTION_CATEGORY_META[activeTab]

  const filteredItems = useMemo(
    () => filterElectorElections(activeCategory.items, debouncedFilters),
    [activeCategory.items, debouncedFilters],
  )

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / limit))
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    if (!hasLoaded) return
    if (page > totalPages) {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous)
        next.set('page', String(totalPages))
        return next
      })
    }
  }, [hasLoaded, page, totalPages, setSearchParams])

  const pageItems = useMemo(
    () => filteredItems.slice((safePage - 1) * limit, safePage * limit),
    [filteredItems, safePage, limit],
  )

  const hasActiveFilters = !sameFilters(filters, INITIAL_FILTERS)
  const filtersDefinition: DataTableFilter[] = [
    {
      id: 'electionCode',
      label: 'Código de elección',
      type: 'search',
      value: filters.electionCode,
      onChange: (value) => updateFilter('electionCode', value),
      placeholder: 'Buscar por código…',
    },
    {
      id: 'startDate',
      label: 'Fecha inicial',
      type: 'date',
      value: filters.startDate,
      onChange: (value) => updateFilter('startDate', value),
    },
    {
      id: 'endDate',
      label: 'Fecha final',
      type: 'date',
      value: filters.endDate,
      onChange: (value) => updateFilter('endDate', value),
    },
  ]

  const guideAction = (
    <Link
      to={ROUTES.protected.elector.guide}
      className={secondaryActionLinkClasses}
    >
      Ver guía de usuario
    </Link>
  )

  const activeCategoryEmpty: DataTableEmpty = (() => {
    if (hasActiveFilters) {
      return {
        title: 'No se encontraron elecciones',
        description:
          'Ninguna elección coincide con los filtros actuales. Limpia los filtros para ver esta categoría.',
        icon: <Search />,
        action: (
          <Button size="sm" variant="secondary" onClick={clearFilters}>
            Limpiar filtros
          </Button>
        ),
      }
    }

    if (
      activeCategory.isPartial &&
      activeCategory.items.length === 0 &&
      activeCategory.error === null
    ) {
      return {
        title: 'No se pudieron cargar todas las elecciones',
        description:
          'No pudimos completar esta categoría. Vuelve a intentarlo para ver la información disponible.',
        action: (
          <Button size="sm" variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        ),
      }
    }

    const meta = activeMeta
    const Icon = meta.icon

    if (activeTab === 'participations') {
      return {
        title: meta.emptyTitle,
        description: meta.emptyDescription,
        icon: <Icon />,
        action:
          categories.available.items.length > 0 ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setActiveTab('available')}
            >
              Ver elecciones disponibles
            </Button>
          ) : (
            guideAction
          ),
      }
    }

    if (activeTab === 'available') {
      return {
        title: meta.emptyTitle,
        description: meta.emptyDescription,
        icon: <Icon />,
        action: guideAction,
      }
    }

    return {
      title: meta.emptyTitle,
      description: meta.emptyDescription,
      icon: <Icon />,
      action:
        categories.participations.items.length > 0 ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setActiveTab('participations')}
          >
            Ver mis participaciones
          </Button>
        ) : undefined,
    }
  })()

  const allFailed =
    hasLoaded && !isInitialLoading && !hasAnySuccess && totalElections === 0
  const firstError = Object.values(categories).find(
    (category) => category.error,
  )?.error

  if (allFailed) {
    return (
      <section aria-labelledby={titleId} className="space-y-5">
        <h2 id={titleId} className="sr-only">
          Elecciones del votante
        </h2>
        <Alert variant="error" title="No se pudieron cargar tus elecciones">
          {firstError
            ? categoryErrorMessage(firstError)
            : 'Ocurrió un problema al consultar tus elecciones. Vuelve a intentarlo.'}
        </Alert>
        <Button onClick={reload}>Reintentar</Button>
      </section>
    )
  }

  const showGlobalEmpty =
    hasLoaded && !isInitialLoading && !isPartial && totalElections === 0

  if (showGlobalEmpty) {
    return (
      <section aria-labelledby={titleId} className="space-y-4">
        <h2 id={titleId} className="sr-only">
          Elecciones del votante
        </h2>
        <EmptyState
          title="Todavía no hay elecciones para ti"
          description="Cuando se habiliten elecciones en las que puedas participar, aparecerán aquí."
          icon={<activeMeta.icon />}
          action={guideAction}
        />
      </section>
    )
  }

  const tabItems: ElectorElectionTabItem[] = ELECTOR_ELECTION_CATEGORY_KEYS.map(
    (key) => {
      const meta = ELECTOR_ELECTION_CATEGORY_META[key]
      const category = categories[key]
      const count = isInitialLoading
        ? '…'
        : `${category.items.length}${category.isPartial ? '+' : ''}`
      return { id: key, label: meta.tabLabel, icon: meta.icon, count }
    },
  )

  const errorMessage =
    activeCategory.error && activeCategory.items.length === 0
      ? categoryErrorMessage(activeCategory.error)
      : null

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h2 id={titleId} className="sr-only">
        Elecciones del votante
      </h2>

      {isPartial && hasLoaded && (
        <Alert
          variant="warning"
          title="Algunas elecciones no se pudieron cargar"
          role="status"
        >
          Los datos que ves pueden estar incompletos. Intenta actualizar la
          vista para completar la información.
          <div className="mt-2">
            <Button size="sm" variant="secondary" onClick={reload}>
              Reintentar
            </Button>
          </div>
        </Alert>
      )}

      {isRefreshing && (
        <p role="status" className="text-sm text-neutral-600">
          Actualizando elecciones…
        </p>
      )}

      <ElectorElectionTabs
        items={tabItems}
        value={activeTab}
        onValueChange={(value) => setActiveTab(value)}
        panelId={panelId}
        ariaLabel="Categorías de elecciones"
        idPrefix={tabsId}
      />

      {unclassified.length > 0 && (
        <Note variant="info" title="Elecciones fuera de estas categorías">
          Hay{' '}
          {unclassified.length === 1
            ? 'una elección pendiente o cancelada'
            : `${unclassified.length} elecciones pendientes o canceladas`}{' '}
          que no aparecen en estas categorías.
        </Note>
      )}

      <div
        key={activeTab}
        className="motion-safe:animate-[elector-fade-in_180ms_ease-out]"
      >
        <TabPanel id={panelId} labelledBy={`${tabsId}-tab-${activeTab}`}>
          <ElectorElectionCategoryPanel
            category={activeCategory}
            meta={activeMeta}
            items={pageItems}
            total={filteredItems.length}
            page={safePage}
            totalPages={totalPages}
            limit={limit}
            filters={filtersDefinition}
            hasActiveFilters={hasActiveFilters}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onClearFilters={clearFilters}
            onRetry={reload}
            errorMessage={errorMessage}
            empty={activeCategoryEmpty}
          />
        </TabPanel>
      </div>
    </section>
  )
}

export type { ElectorElectionsViewProps }
