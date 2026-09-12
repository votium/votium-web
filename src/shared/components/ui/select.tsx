import { cn } from '@/shared/utils/cn'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Field } from './field'

interface Option {
  value: string
  label: ReactNode
  disabled?: boolean
}

interface SelectProps extends React.ComponentPropsWithoutRef<'select'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  /** Renders the label in a visually-hidden (sr-only) state to save space. */
  hideLabel?: boolean
  placeholder?: string
  options?: Option[]
  children?: ReactNode
  containerClassName?: string
}

export function Select({
  id,
  label,
  helper,
  error,
  required,
  hideLabel,
  placeholder,
  options,
  children,
  className,
  containerClassName,
  ...rest
}: SelectProps) {
  const describedById = error
    ? `${id}-error`
    : helper
      ? `${id}-helper`
      : undefined

  return (
    <Field
      id={id}
      label={label}
      helper={helper}
      error={error}
      required={required}
      labelClassName={hideLabel ? 'sr-only' : undefined}
      className={containerClassName}
    >
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          className={cn(
            'focus-visible:border-primary-500 focus-visible:ring-primary-500 h-11 w-full appearance-none rounded-md border bg-white py-2 pr-10 pl-3 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60',
            error &&
              'border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500',
            className,
          )}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  {option.label}
                </option>
              ))
            : children}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400"
        >
          <ChevronDown className="h-4 w-4" />
        </span>
      </div>
    </Field>
  )
}

export type { SelectProps, Option }
