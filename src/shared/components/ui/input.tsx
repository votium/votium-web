import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'
import { Field } from './field'

interface InputProps extends React.ComponentPropsWithoutRef<'input'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  /** Renders the label in a visually-hidden (sr-only) state to save space. */
  hideLabel?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
  containerClassName?: string
}

const baseInputClasses =
  'h-11 w-full rounded-md border bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-600 ease-out transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60'

export function Input({
  id,
  label,
  helper,
  error,
  required,
  hideLabel,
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
    </Field>
  )
}

export type { InputProps }
