import { useId, useRef, useState } from 'react'
import { cn } from '@/shared/utils/cn'
import type { KeyboardEvent, ReactNode } from 'react'

type AccordionType = 'single' | 'multiple'
type AccordionHeadingLevel = 'h2' | 'h3' | 'h4'

export interface AccordionItem {
  id: string
  header: ReactNode
  panel: ReactNode
  headingLevel?: AccordionHeadingLevel
  className?: string
}

export interface AccordionProps {
  items: AccordionItem[]
  type?: AccordionType
  value?: string[]
  onValueChange?: (value: string[]) => void
  idPrefix?: string
  list?: boolean
  className?: string
}

const headingTags: Record<AccordionHeadingLevel, 'h2' | 'h3' | 'h4'> = {
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
}

export function Accordion({
  items,
  type = 'single',
  value: externalValue,
  onValueChange,
  idPrefix,
  list = false,
  className,
}: AccordionProps) {
  const autoId = useId()
  const prefix = idPrefix ?? autoId
  const [internalValue, setInternalValue] = useState<string[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const triggerRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map())
  const panelRefs = useRef<Map<string, HTMLDivElement | null>>(new Map())

  const isControlled = externalValue !== undefined
  const value = isControlled ? externalValue : internalValue

  const setValue = (next: string[]) => {
    if (isControlled) {
      onValueChange?.(next)
    } else {
      setInternalValue(next)
    }
  }

  const isOpen = (id: string) => value.includes(id)

  const focusTrigger = (index: number) => {
    const item = items[index]
    if (!item) return
    setActiveIndex(index)
    triggerRefs.current.get(item.id)?.focus()
  }

  const handleToggle = (id: string) => {
    const open = isOpen(id)
    const index = items.findIndex((item) => item.id === id)
    if (index !== -1) setActiveIndex(index)

    let next: string[]
    if (type === 'single') {
      next = open ? [] : [id]
    } else {
      next = open ? value.filter((current) => current !== id) : [...value, id]
    }
    setValue(next)

    if (open) {
      const panel = panelRefs.current.get(id)
      if (panel?.contains(document.activeElement)) {
        triggerRefs.current.get(id)?.focus()
      }
    }
  }

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const lastIndex = items.length - 1
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        focusTrigger(index === lastIndex ? 0 : index + 1)
        break
      case 'ArrowUp':
        event.preventDefault()
        focusTrigger(index === 0 ? lastIndex : index - 1)
        break
      case 'Home':
        event.preventDefault()
        focusTrigger(0)
        break
      case 'End':
        event.preventDefault()
        focusTrigger(lastIndex)
        break
    }
  }

  const renderItem = (item: AccordionItem, index: number) => {
    const open = isOpen(item.id)
    const triggerId = `${prefix}-${item.id}-trigger`
    const panelId = `${prefix}-${item.id}-panel`
    const HeadingTag = headingTags[item.headingLevel ?? 'h2']
    const content = (
      <>
        <HeadingTag>
          <button
            id={triggerId}
            ref={(node) => {
              triggerRefs.current.set(item.id, node)
            }}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            tabIndex={activeIndex === index ? 0 : -1}
            onClick={() => handleToggle(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className="focus-visible:ring-primary-500 flex w-full items-center gap-3 rounded-md text-left focus-visible:ring-2 focus-visible:outline-none"
          >
            {item.header}
          </button>
        </HeadingTag>
        {open ? (
          <div
            id={panelId}
            ref={(node) => {
              panelRefs.current.set(item.id, node)
            }}
            role="region"
            aria-labelledby={triggerId}
          >
            {item.panel}
          </div>
        ) : null}
      </>
    )

    if (list) {
      return (
        <li key={item.id} className={cn('list-none', item.className)}>
          {content}
        </li>
      )
    }
    return (
      <div key={item.id} className={item.className}>
        {content}
      </div>
    )
  }

  if (list) {
    return (
      <ol className={cn('flex flex-col', className)}>
        {items.map(renderItem)}
      </ol>
    )
  }
  return (
    <div className={cn('flex flex-col', className)}>
      {items.map(renderItem)}
    </div>
  )
}

export type { AccordionType, AccordionHeadingLevel }
