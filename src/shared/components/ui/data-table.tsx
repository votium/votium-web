import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, Filter } from 'lucide-react'
import { Alert } from './alert'
import { Button } from './button'
import { Checkbox } from './checkbox'
import { EmptyState } from './empty-state'
import { FilterInput } from './filter-input'
import { Input } from './input'
import { Pagination } from './pagination'
import { Select } from './select'
import { Skeleton } from './skeleton'
import { cn } from '@/shared/utils/cn'

export interface DataTableColumn<TData> {
  /** Unique id; also the default value source for cells (`String(row[id])`). */
  id: string
  /** Rendered in <th>. Plain text or any ReactNode. */
  header: ReactNode
  /** Cell renderer. Defaults to `String(row[id])` when omitted. */
  cell?: (row: TData) => ReactNode
  /** Text alignment. Defaults to 'start'. */
  align?: 'start' | 'center' | 'end'
  /** Applies `text-right tabular-nums` for numeric data. */
  numeric?: boolean
  /** Optional width utility (e.g. 'w-40'). Enables `table-fixed` layouts. */
  width?: string
  className?: string
}

export interface DataTableFilterOption {
  value: string
  label: ReactNode
}

export interface DataTableFilter {
  id: string
  label: ReactNode
  /** `date` renders a native `<input type="date">` (`YYYY-MM-DD`). */
  type: 'search' | 'select' | 'date'
  value: string
  onChange: (value: string) => void
  placeholder?: string
  options?: DataTableFilterOption[]
}

export interface DataTableSelection {
  selectedKeys: (string | number)[]
  onSelectionChange: (keys: (string | number)[]) => void
}

export interface DataTableEmpty {
  title: string
  description?: ReactNode
  action?: ReactNode
  icon?: ReactNode
}

export interface DataTableLabels {
  /** aria-label of the scroll region; default `Tabla de ${itemLabel}`. */
  tableLabel?: string
  /** Default `Cargando ${itemLabel}…`. */
  loading?: string
  /** Page-size selector label; default 'Filas por página'. */
  pageSize?: string
  /** Header checkbox label; default 'Seleccionar todas las filas'. */
  selectAllRows?: string
}

export interface DataTableProps<TData> {
  /** Column definitions of the table layout. Ignored when `renderCard` is set. */
  columns?: DataTableColumn<TData>[]
  rows: TData[]
  total: number
  page: number
  pageSize: number
  /** Backend-provided page count. Falls back to `total / pageSize` when omitted. */
  totalPages?: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  /** Hides the pagination nav and the page-size selector (single-page lists). */
  hidePagination?: boolean
  rowKey: (row: TData) => string | number
  rowClassName?: (row: TData) => string | undefined
  isLoading?: boolean
  error?: string | null
  onRetry?: () => void
  itemLabel?: string
  filters?: DataTableFilter[]
  toolbarActions?: ReactNode
  isRowSelectable?: (row: TData) => boolean
  selection?: DataTableSelection
  /** Accessible name of each row checkbox; default `Seleccionar fila {key}`. */
  selectionLabel?: (row: TData) => string
  empty?: DataTableEmpty
  labels?: DataTableLabels
  className?: string
  /**
   * Renders each row as a card in a responsive grid instead of a table
   * (`DESIGN_SYSTEM.md` §12.1). Toolbar, states and pagination are shared.
   */
  renderCard?: (row: TData) => ReactNode
  /**
   * Grid classes used for `renderCard` rows. Defaults to
   * `sm:grid-cols-2 xl:grid-cols-3` with a shared `gap-4`.
   */
  cardGridClassName?: string
}

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100]
const MAX_SKELETON_ROWS = 10

function columnClasses<TData>(column: DataTableColumn<TData>) {
  const align = column.align ?? (column.numeric ? 'end' : 'start')
  const alignClass =
    align === 'center'
      ? 'text-center'
      : align === 'end'
        ? 'text-right'
        : 'text-left'
  return {
    header: alignClass,
    cell: cn(alignClass, column.numeric && 'tabular-nums'),
  }
}

function defaultCellValue<TData>(row: TData, id: string): ReactNode {
  const value = (row as Record<string, unknown>)[id]
  return value == null ? '' : String(value)
}

interface TableSkeletonRowsProps {
  columnCount: number
  rowCount: number
  hasSelection: boolean
}

function TableSkeletonRows({
  columnCount,
  rowCount,
  hasSelection,
}: TableSkeletonRowsProps) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <tr key={rowIndex} aria-hidden="true">
          {hasSelection && (
            <td className="px-4 py-3">
              <Skeleton variant="rect" width={20} height={20} />
            </td>
          )}
          {Array.from({ length: columnCount }).map((_, columnIndex) => (
            <td key={columnIndex} className="px-4 py-3">
              <Skeleton variant="text" height={14} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function DataTable<TData>({
  columns = [],
  rows,
  total,
  page,
  pageSize,
  totalPages: providedTotalPages,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  hidePagination = false,
  rowKey,
  rowClassName,
  isLoading = false,
  error = null,
  onRetry,
  itemLabel,
  filters,
  toolbarActions,
  isRowSelectable,
  selection,
  selectionLabel,
  empty,
  labels,
  className,
  renderCard,
  cardGridClassName,
}: DataTableProps<TData>) {
  const uid = useId()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const noun = itemLabel ?? 'registros'
  const tableLabel =
    labels?.tableLabel ??
    (itemLabel ? `Tabla de ${itemLabel}` : 'Tabla de datos')

  const pageSizeId = `${uid}-page-size`
  const filtersPanelId = `${uid}-filters`
  const selectedSet = new Set(selection?.selectedKeys ?? [])

  const renderFilter = (filter: DataTableFilter, suffix: string) => {
    const id = `${filter.id}-${uid}${suffix}`
    if (filter.type === 'select') {
      return (
        <Select
          key={`${filter.id}${suffix}`}
          id={id}
          label={filter.label}
          hideLabel
          value={filter.value}
          onChange={(event) => filter.onChange(event.target.value)}
          placeholder={filter.placeholder}
          options={filter.options}
          containerClassName="w-full sm:min-w-40 sm:max-w-xs sm:flex-1 lg:flex-none lg:w-48"
        />
      )
    }
    if (filter.type === 'date') {
      return (
        <Input
          key={`${filter.id}${suffix}`}
          id={id}
          type="date"
          label={filter.label}
          hideLabel
          value={filter.value}
          onChange={(event) => filter.onChange(event.target.value)}
          placeholder={filter.placeholder}
          containerClassName="w-full sm:min-w-44 sm:max-w-sm sm:flex-1 lg:flex-none lg:w-48"
        />
      )
    }
    return (
      <FilterInput
        key={`${filter.id}${suffix}`}
        id={id}
        label={filter.label}
        value={filter.value}
        onChange={(event) => filter.onChange(event.target.value)}
        placeholder={filter.placeholder}
        containerClassName="w-full sm:min-w-44 sm:max-w-sm sm:flex-1 lg:flex-none lg:w-64"
      />
    )
  }

  const selectableKeys = rows
    .filter((row) => !isRowSelectable || isRowSelectable(row))
    .map(rowKey)
  const allSelectableSelected =
    selectableKeys.length > 0 &&
    selectableKeys.every((key) => selectedSet.has(key))
  const someSelected = selectableKeys.some((key) => selectedSet.has(key))

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return undefined
    const update = () => {
      setCanScrollRight(
        element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      )
    }
    update()
    element.addEventListener('scroll', update, { passive: true })
    const resizeObserver = new ResizeObserver(update)
    resizeObserver.observe(element)
    return () => {
      element.removeEventListener('scroll', update)
      resizeObserver.disconnect()
    }
  }, [rows, columns, total, isLoading, error])

  const totalPages = Math.max(
    1,
    providedTotalPages ?? Math.ceil(total / pageSize),
  )

  const summary: string = isLoading
    ? (labels?.loading ?? `Cargando ${noun}…`)
    : total === 0
      ? `No se encontraron ${noun}`
      : `Mostrando ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} de ${total} ${noun}`

  const toggleRow = (key: string | number) => {
    if (!selection) return
    const next = new Set(selection.selectedKeys)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    selection.onSelectionChange([...next])
  }

  const toggleAll = () => {
    if (!selection) return
    const next = new Set(selection.selectedKeys)
    if (allSelectableSelected) {
      for (const key of selectableKeys) next.delete(key)
    } else {
      for (const key of selectableKeys) next.add(key)
    }
    selection.onSelectionChange([...next])
  }

  const showToolbar = (filters?.length ?? 0) > 0 || toolbarActions != null
  const showEmpty = !isLoading && !error && total === 0
  const cardGridClasses = cn(
    'grid gap-4',
    cardGridClassName ?? 'sm:grid-cols-2 xl:grid-cols-3',
  )

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border border-neutral-200 bg-white',
        className,
      )}
    >
      {showToolbar && (
        <div className="border-b border-neutral-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              {filters && filters.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((open) => !open)}
                  aria-expanded={mobileFiltersOpen}
                  aria-controls={filtersPanelId}
                  className="focus-visible:ring-primary-500 inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition-colors duration-200 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:outline-none sm:hidden"
                >
                  <Filter aria-hidden="true" className="h-4 w-4" />
                  Filtros
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      mobileFiltersOpen && 'rotate-180',
                    )}
                  />
                </button>
              )}
              <div className="hidden sm:flex sm:flex-wrap sm:items-end sm:gap-3">
                {filters?.map((filter) => renderFilter(filter, '-desktop'))}
              </div>
            </div>
            {toolbarActions != null && (
              <div className="flex flex-wrap items-center gap-2">
                {toolbarActions}
              </div>
            )}
          </div>
          {filters && filters.length > 0 && (
            <div
              id={filtersPanelId}
              className={cn(
                'mt-3 flex-col gap-3 sm:hidden',
                mobileFiltersOpen ? 'flex' : 'hidden',
              )}
            >
              {filters.map((filter) => renderFilter(filter, '-mobile'))}
            </div>
          )}
        </div>
      )}

      {error ? (
        <div className="p-4">
          <Alert variant="error" title={`Error al cargar ${noun}`}>
            {error}
          </Alert>
          {onRetry && (
            <div className="mt-3">
              <Button onClick={onRetry}>Reintentar</Button>
            </div>
          )}
        </div>
      ) : showEmpty ? (
        <EmptyState
          title={empty?.title ?? `No se encontraron ${noun}`}
          description={empty?.description}
          action={empty?.action}
          icon={empty?.icon}
          className="!border-0"
        />
      ) : (
        <>
          {renderCard ? (
            <div className="p-4">
              {isLoading ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={cardGridClasses}
                >
                  <p className="sr-only">
                    {labels?.loading ?? `Cargando ${noun}…`}
                  </p>
                  {Array.from({
                    length: Math.min(Math.max(pageSize, 1), MAX_SKELETON_ROWS),
                  }).map((_, index) => (
                    <Skeleton
                      key={index}
                      variant="rect"
                      className="h-36 w-full"
                    />
                  ))}
                </div>
              ) : (
                <ul className={cardGridClasses}>
                  {rows.map((row) => (
                    <li key={rowKey(row)} className={rowClassName?.(row)}>
                      {renderCard(row)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="relative">
              <div
                ref={scrollRef}
                role="region"
                aria-label={tableLabel}
                aria-busy={isLoading || undefined}
                tabIndex={0}
                className="focus-visible:ring-primary-500 overflow-x-auto focus-visible:ring-2 focus-visible:outline-none"
              >
                <table className="hidden w-full text-left text-sm sm:table">
                  <caption className="sr-only">{tableLabel}</caption>
                  <thead className="bg-neutral-50 text-neutral-600">
                    <tr>
                      {selection && (
                        <th scope="col" className="w-12 px-4 py-3">
                          <Checkbox
                            size="sm"
                            checked={allSelectableSelected}
                            indeterminate={
                              someSelected && !allSelectableSelected
                            }
                            disabled={isLoading || selectableKeys.length === 0}
                            aria-label={
                              labels?.selectAllRows ??
                              'Seleccionar todas las filas'
                            }
                            onChange={toggleAll}
                          />
                        </th>
                      )}
                      {columns.map((column) => {
                        const { header: headerClass } = columnClasses(column)
                        return (
                          <th
                            key={column.id}
                            scope="col"
                            className={cn(
                              'px-4 py-3 font-semibold',
                              headerClass,
                              column.className,
                            )}
                          >
                            {column.header}
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {isLoading ? (
                      <TableSkeletonRows
                        columnCount={columns.length}
                        rowCount={Math.min(
                          Math.max(pageSize, 1),
                          MAX_SKELETON_ROWS,
                        )}
                        hasSelection={selection != null}
                      />
                    ) : (
                      rows.map((row) => {
                        const key = rowKey(row)
                        const isSelected = selectedSet.has(key)
                        const selectable =
                          !isRowSelectable || isRowSelectable(row)
                        return (
                          <tr
                            key={key}
                            className={cn(
                              'hover:bg-neutral-50',
                              isSelected && 'bg-primary-50',
                              rowClassName?.(row),
                            )}
                          >
                            {selection && (
                              <td className="px-4 py-3">
                                <Checkbox
                                  size="sm"
                                  checked={isSelected}
                                  disabled={isLoading || !selectable}
                                  aria-label={
                                    selectionLabel
                                      ? selectionLabel(row)
                                      : `Seleccionar fila ${key}`
                                  }
                                  onChange={() => toggleRow(key)}
                                />
                              </td>
                            )}
                            {columns.map((column) => {
                              const { cell: cellClass } = columnClasses(column)
                              return (
                                <td
                                  key={column.id}
                                  className={cn(
                                    'px-4 py-3 align-middle whitespace-nowrap',
                                    cellClass,
                                    column.className,
                                  )}
                                >
                                  {column.cell
                                    ? column.cell(row)
                                    : defaultCellValue(row, column.id)}
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
                <ul className="divide-y divide-neutral-100 sm:hidden">
                  {isLoading
                    ? Array.from({
                        length: Math.min(
                          Math.max(pageSize, 1),
                          MAX_SKELETON_ROWS,
                        ),
                      }).map((_, rowIndex) => (
                        <li
                          key={rowIndex}
                          aria-hidden="true"
                          className="space-y-3 p-4"
                        >
                          <Skeleton variant="text" height={16} width="60%" />
                          <Skeleton variant="text" height={14} width="80%" />
                          <Skeleton variant="text" height={14} width="45%" />
                        </li>
                      ))
                    : rows.map((row) => {
                        const key = rowKey(row)
                        const isSelected = selectedSet.has(key)
                        const selectable =
                          !isRowSelectable || isRowSelectable(row)
                        return (
                          <li
                            key={key}
                            className={cn('p-4', rowClassName?.(row))}
                          >
                            <dl className="divide-y divide-neutral-100">
                              {columns.map((column) => (
                                <div
                                  key={column.id}
                                  className="py-2.5 first:pt-0 last:pb-0"
                                >
                                  <dt className="text-[11px] font-semibold tracking-wide text-neutral-500 uppercase">
                                    {column.header}
                                  </dt>
                                  <dd className="mt-1 text-sm text-neutral-900">
                                    {column.cell
                                      ? column.cell(row)
                                      : defaultCellValue(row, column.id)}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                            {selection && (
                              <div className="mt-3">
                                <Checkbox
                                  size="sm"
                                  checked={isSelected}
                                  disabled={isLoading || !selectable}
                                  aria-label={
                                    selectionLabel
                                      ? selectionLabel(row)
                                      : `Seleccionar fila ${key}`
                                  }
                                  onChange={() => toggleRow(key)}
                                />
                              </div>
                            )}
                          </li>
                        )
                      })}
                </ul>
              </div>
              {canScrollRight && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent"
                />
              )}
            </div>
          )}

          <footer className="flex flex-col gap-3 border-t border-neutral-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p role="status" className="text-sm text-neutral-600">
                {summary}
              </p>
              {!hidePagination && onPageSizeChange && (
                <label
                  htmlFor={pageSizeId}
                  className="flex cursor-pointer items-center gap-2 text-sm text-neutral-600"
                >
                  <span>{labels?.pageSize ?? 'Filas por página'}</span>
                  <span className="relative inline-flex">
                    <select
                      id={pageSizeId}
                      value={String(pageSize)}
                      onChange={(event) =>
                        onPageSizeChange(Number(event.target.value))
                      }
                      disabled={isLoading}
                      className={cn(
                        'focus-visible:border-primary-500 focus-visible:ring-primary-500 h-9 cursor-pointer appearance-none rounded-md border border-neutral-300 bg-white pr-8 pl-3 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60',
                      )}
                    >
                      {pageSizeOptions.map((option) => (
                        <option key={option} value={String(option)}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-neutral-400"
                    />
                  </span>
                </label>
              )}
            </div>
            {!hidePagination && total > 0 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={onPageChange}
                disabled={isLoading}
              />
            )}
          </footer>
        </>
      )}
    </div>
  )
}
