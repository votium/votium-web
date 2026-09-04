import { cn } from '@/shared/utils/cn'
import { Eye, EyeOff } from 'lucide-react'
import { useState, type ReactNode } from 'react'

interface PasswordInputProps extends Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'type'
> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  containerClassName?: string
}

const baseInputClasses =
  'h-11 w-full rounded-md border bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 ease-out transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 disabled:opacity-60'

export function PasswordInput({
  id,
  label,
  helper,
  error,
  required,
  className,
  containerClassName,
  disabled,
  ...rest
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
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
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          disabled={disabled}
          className={cn(
            baseInputClasses,
            'pr-11',
            error &&
              'border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500',
            className,
          )}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          disabled={disabled}
          className="focus-visible:ring-ring absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-2 text-neutral-400 transition-colors hover:text-neutral-600 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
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

export type { PasswordInputProps }
