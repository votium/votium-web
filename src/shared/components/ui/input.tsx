import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'

interface InputProps extends React.ComponentPropsWithoutRef<'input'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
  containerClassName?: string
}

const baseInputClasses =
  'h-11 w-full rounded-md border bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 ease-out transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 disabled:opacity-60'

export function Input({
  id,
  label,
  helper,
  error,
  required,
  leadingIcon,
  trailingIcon,
  className,
  containerClassName,
  type = 'text',
  ...rest
}: InputProps) {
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
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
          >
            <span className="flex h-5 w-5 items-center justify-center">
              {leadingIcon}
            </span>
          </span>
        )}
        <input
          id={id}
          type={type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          className={cn(
            baseInputClasses,
            leadingIcon && 'pl-10',
            trailingIcon && 'pr-10',
            error &&
              'border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500',
            className,
          )}
          {...rest}
        />
        {trailingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400"
          >
            <span className="flex h-5 w-5 items-center justify-center">
              {trailingIcon}
            </span>
          </span>
        )}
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

export type { InputProps }
