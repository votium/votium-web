import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'

export interface FieldProps {
  id?: string
  label?: ReactNode
  htmlFor?: string
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  labelClassName?: string
  className?: string
  children: ReactNode
}

export interface BaseFieldProps {
  id?: string
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
}

export function Field({
  id,
  label,
  htmlFor = id,
  helper,
  error,
  required,
  labelClassName,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className={cn('text-sm font-medium text-neutral-700', labelClassName)}
        >
          {label}
          {required && (
            <span className="text-error-600" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      {children}
      {helper && !error && (
        <p id={`${id}-helper`} className="text-sm text-neutral-600">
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
