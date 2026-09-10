import { cn } from '@/shared/utils/cn'
import { Check, Minus } from 'lucide-react'
import { forwardRef, useId, type ReactNode } from 'react'

interface CheckboxProps extends Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'type' | 'children' | 'size'
> {
  label?: ReactNode
  indeterminate?: boolean
  error?: boolean
  /** Compact variant for dense layouts (e.g. table cells). Default `md`. */
  size?: 'md' | 'sm'
}

const sizeLabelClasses: Record<NonNullable<CheckboxProps['size']>, string> = {
  md: 'min-h-[44px] gap-3 py-1',
  sm: 'min-h-6 min-w-6 justify-center gap-0 py-0',
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    {
      id,
      label,
      indeterminate = false,
      error,
      size = 'md',
      className,
      disabled,
      ...rest
    },
    ref,
  ) {
    const autoId = useId()
    const checkboxId = id ?? `checkbox-${autoId}`

    const handleRef = (node: HTMLInputElement | null) => {
      if (node) node.indeterminate = indeterminate
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    }

    return (
      <label
        htmlFor={checkboxId}
        className={cn(
          'inline-flex cursor-pointer items-center',
          sizeLabelClasses[size],
          disabled && 'cursor-not-allowed opacity-60',
          className,
        )}
      >
        <span className="relative inline-flex h-5 w-5 shrink-0">
          <input
            id={checkboxId}
            type="checkbox"
            ref={handleRef}
            disabled={disabled}
            aria-invalid={error || undefined}
            className={cn(
              'peer focus-visible:ring-primary-500 h-5 w-5 cursor-pointer appearance-none rounded-sm border transition-[border-color,box-shadow,background-color] duration-200 ease-out focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed',
              indeterminate || rest.checked
                ? 'border-primary-500 bg-primary-500'
                : 'border-neutral-300 bg-white',
              error && 'border-error-500 focus-visible:ring-error-500',
            )}
            {...rest}
          />
          {indeterminate ? (
            <Minus
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-5 w-5 p-0.5 text-white"
            />
          ) : (
            <Check
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 hidden h-5 w-5 p-0.5 text-white peer-checked:block"
            />
          )}
        </span>
        {label && <span className="text-sm text-neutral-800">{label}</span>}
      </label>
    )
  },
)

export type { CheckboxProps }
