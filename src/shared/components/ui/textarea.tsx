import { cn } from '@/shared/utils/cn'
import type { ReactNode } from 'react'
import { Field } from './field'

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
  'min-h-[88px] w-full rounded-md border bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-600 ease-out transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60'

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
    <Field
      id={id}
      label={label}
      helper={helper}
      error={error}
      required={required}
      className={containerClassName}
    >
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
    </Field>
  )
}

export type { TextareaProps }
