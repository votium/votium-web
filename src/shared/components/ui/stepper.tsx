import { useId, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'
import { Accordion, type AccordionItem } from './accordion'
import { Button } from './button'

export interface StepperItem {
  id: string
  title: string
  content?: ReactNode
}

export interface StepperProps {
  items: StepperItem[]
  navigation?: boolean
  labelPrev?: string
  labelNext?: string
  idPrefix?: string
  className?: string
}

export function Stepper({
  items,
  navigation = true,
  labelPrev = 'Anterior',
  labelNext = 'Siguiente',
  idPrefix,
  className,
}: StepperProps) {
  const autoId = useId()
  const prefix = idPrefix ?? autoId
  const [openId, setOpenId] = useState<string | null>(null)

  const total = items.length
  const openIndex = openId ? items.findIndex((item) => item.id === openId) : -1
  const statusText = openIndex !== -1 ? `Paso ${openIndex + 1} de ${total}` : ''

  const focusTrigger = (id: string) => {
    document.getElementById(`${prefix}-${id}-trigger`)?.focus()
  }

  const goTo = (index: number) => {
    const item = items[index]
    if (!item) return
    setOpenId(item.id)
    requestAnimationFrame(() => focusTrigger(item.id))
  }

  if (items.length === 0) {
    return null
  }

  const accordionItems: AccordionItem[] = items.map((item, index) => {
    const open = openId === item.id
    return {
      id: item.id,
      headingLevel: 'h3',
      className: cn(
        'relative rounded-lg border border-neutral-200 bg-white p-2 shadow-sm',
        open ? 'border-primary-300' : '',
      ),
      header: (
        <span className="flex w-full items-center gap-3 text-sm">
          <span
            aria-hidden="true"
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors',
              open
                ? 'bg-primary-500 text-white'
                : 'bg-neutral-100 text-neutral-600',
            )}
          >
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 font-semibold text-neutral-900">
            {item.title}
          </span>
          <span className="hidden text-xs font-normal text-neutral-500 sm:inline">
            Paso {index + 1} de {total}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'h-4 w-4 shrink-0 text-neutral-500 transition-transform',
              open ? 'rotate-180' : '',
            )}
          />
        </span>
      ),
      panel: (
        <div className="px-3 pt-2 pb-1">
          {item.content ? (
            <div className="text-sm text-neutral-700">{item.content}</div>
          ) : null}
          {navigation ? (
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-neutral-200 pt-3 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <Button
                variant="secondary"
                size="md"
                className="w-full whitespace-nowrap sm:w-auto"
                icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                disabled={index === 0}
                onClick={() => goTo(index - 1)}
              >
                {labelPrev}
              </Button>
              <Button
                variant="primary"
                size="md"
                className="w-full whitespace-nowrap sm:w-auto"
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                disabled={index === total - 1}
                onClick={() => goTo(index + 1)}
              >
                {labelNext}
              </Button>
            </div>
          ) : null}
        </div>
      ),
    }
  })

  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden="true"
        className="absolute top-0 bottom-0 left-6 w-px -translate-x-1/2 bg-neutral-200"
      />
      <Accordion
        idPrefix={prefix}
        type="single"
        list
        value={openId ? [openId] : []}
        onValueChange={(next) => setOpenId(next[0] ?? null)}
        items={accordionItems}
        className="space-y-6"
      />
      <p role="status" className="sr-only">
        {statusText}
      </p>
    </div>
  )
}
