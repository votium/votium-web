import { cn } from '@/shared/utils/cn'
import { useId, useRef, useState, type ReactNode } from 'react'

type TooltipSide = 'top' | 'bottom'

interface TooltipProps {
  label: ReactNode
  children: ReactNode
  side?: TooltipSide
  delay?: number
  className?: string
}

const tooltipPositionClasses: Record<TooltipSide, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
}

export function Tooltip({
  label,
  children,
  side = 'top',
  delay = 200,
  className,
}: TooltipProps) {
  const tooltipId = useId()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [visible, setVisible] = useState(false)

  const show = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setVisible(true), delay)
  }

  const hide = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setVisible(false)
  }

  return (
    <span className="relative inline-flex">
      <span
        aria-describedby={typeof label === 'string' ? tooltipId : undefined}
        onFocus={show}
        onBlur={hide}
        onMouseEnter={show}
        onMouseLeave={hide}
        className="inline-flex"
      >
        {children}
      </span>
      {visible && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'pointer-events-none absolute left-1/2 z-50 w-max max-w-[16rem] -translate-x-1/2 rounded-md bg-neutral-900 px-2.5 py-1.5 text-center text-xs leading-relaxed text-white shadow-md',
            tooltipPositionClasses[side],
            className,
          )}
        >
          {label}
        </span>
      )}
    </span>
  )
}

export type { TooltipProps, TooltipSide }
