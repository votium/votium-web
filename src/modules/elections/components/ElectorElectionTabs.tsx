import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import type { ElectorElectionCategoryKey } from '../types'

export interface ElectorElectionTabItem {
  id: ElectorElectionCategoryKey
  label: string
  icon: LucideIcon
  count: string
}

interface ElectorElectionTabsProps {
  items: ElectorElectionTabItem[]
  value: ElectorElectionCategoryKey
  onValueChange: (value: ElectorElectionCategoryKey) => void
  panelId: string
  idPrefix: string
  ariaLabel: string
}

export function ElectorElectionTabs({
  items,
  value,
  onValueChange,
  panelId,
  idPrefix,
  ariaLabel,
}: ElectorElectionTabsProps) {
  const tabRefs = useRef<
    Map<ElectorElectionCategoryKey, HTMLButtonElement | null>
  >(new Map())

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
      className="flex w-full gap-1 overflow-x-auto border-b border-neutral-200"
    >
      {items.map((item, index) => {
        const selected = item.id === value
        const Icon = item.icon

        return (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current.set(item.id, node)
            }}
            id={`${idPrefix}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'focus-visible:ring-info-500 relative inline-flex min-h-11 flex-none items-center gap-2 rounded-t-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none sm:px-4',
              selected
                ? 'bg-info-50/70 text-info-700 after:bg-info-600 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full'
                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900',
            )}
          >
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                selected ? 'text-info-600' : 'text-neutral-400',
              )}
              aria-hidden="true"
            />
            <span>{item.label}</span>
            <span
              className={cn(
                'min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs font-medium tabular-nums',
                selected
                  ? 'text-info-700 ring-info-700/10 bg-white ring-1'
                  : 'bg-neutral-100 text-neutral-600',
              )}
            >
              {item.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export type { ElectorElectionTabsProps }
