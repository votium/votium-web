import { useId, useRef } from 'react'
import { cn } from '@/shared/utils/cn'
import type { KeyboardEvent, ReactNode } from 'react'

export interface TabItem {
  id: string
  label: string
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onValueChange: (value: string) => void
  /** Todas las pestañas controlan el mismo panel, por eso se declara su id. */
  panelId: string
  ariaLabel?: string
  idPrefix?: string
  className?: string
}

export function Tabs({
  items,
  value,
  onValueChange,
  panelId,
  ariaLabel,
  idPrefix,
  className,
}: TabsProps) {
  const autoId = useId()
  const prefix = idPrefix ?? autoId
  const tabRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map())

  const focusTab = (index: number) => {
    const item = items[index]
    if (!item) return
    onValueChange(item.id)
    tabRefs.current.get(item.id)?.focus()
  }

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const lastIndex = items.length - 1
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault()
        focusTab(index === lastIndex ? 0 : index + 1)
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault()
        focusTab(index === 0 ? lastIndex : index - 1)
        break
      case 'Home':
        event.preventDefault()
        focusTab(0)
        break
      case 'End':
        event.preventDefault()
        focusTab(lastIndex)
        break
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-neutral-100 p-1',
        className,
      )}
    >
      {items.map((item, index) => {
        const selected = item.id === value
        return (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current.set(item.id, node)
            }}
            id={`${prefix}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'focus-visible:ring-primary-500 min-h-11 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none',
              selected
                ? 'text-primary-700 bg-white shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900',
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

export interface TabPanelProps {
  id: string
  labelledBy: string
  className?: string
  children: ReactNode
}

export function TabPanel({
  id,
  labelledBy,
  className,
  children,
}: TabPanelProps) {
  return (
    <div
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      tabIndex={0}
      className={cn(
        'focus-visible:ring-primary-500 rounded-lg focus-visible:ring-2 focus-visible:outline-none',
        className,
      )}
    >
      {children}
    </div>
  )
}
