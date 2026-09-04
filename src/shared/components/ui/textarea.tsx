import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'

interface TextareaProps extends React.ComponentPropsWithoutRef<'textarea'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  resize?: 'none' | 'vertical' | 'both'
  containerClassName?: string
}

const resizeClasses: Record<NonNullable<TextareaProps['resize']>, string> = {
  none: 'resize-none',
  vertical: 'resize-y',
  both: 'resize',
}

const baseTextareaClasses =
  'min-h-[88px] w-full rounded-md border bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 ease-out transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 disabled:opacity-60'

export function Textarea({
  id,
  label,
  helper,
  error,
  required,
  resize = 'vertical',
  className,
  containerClassName,
  ...rest
}: TextareaProps) {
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
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedById}
        aria-required={required || undefined}
        className={cn(
          baseTextareaClasses,
          resizeClasses[resize],
          error &&
            'border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500',
          className,
        )}
        {...rest}
      />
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

export type { TextareaProps }
