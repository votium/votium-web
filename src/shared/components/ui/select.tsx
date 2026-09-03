import { cn } from '@/shared/utils/cn'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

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
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-neutral-700">
          {label}
          {required && (
            <span className="text-error-600" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          className={cn(
            'focus-visible:border-primary-500 focus-visible:ring-primary-500/30 h-11 w-full appearance-none rounded-md border bg-white py-2 pr-10 pl-3 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 disabled:opacity-60',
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
      {helper && !error && (
        <p id={`${id}-helper`} className="text-sm text-neutral-500">
          {helper}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-error-600 flex items-start gap-1.5 text-sm"
        >
          {error}
        </p>
      )}
    </div>
  )
}

export type { SelectProps, Option }
