import { cn } from '@/shared/utils/cn'
import { useId, type ReactNode } from 'react'

interface RadioOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

interface RadioGroupProps {
  name?: string
  value: string | null
  onValueChange: (value: string) => void
  options: RadioOption[]
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  direction?: 'row' | 'column'
  className?: string
}

export function RadioGroup({
  name,
  value,
  onValueChange,
  options,
  label,
  helper,
  error,
  required,
  direction = 'column',
  className,
}: RadioGroupProps) {
  const autoId = useId()
  const groupName = name ?? `radio-${autoId}`
  const groupId = `radio-group-${autoId}`

  return (
    <fieldset className={cn('flex flex-col gap-1.5', className)}>
      <legend className="text-sm font-medium text-neutral-700">
        {label}
        {required && (
          <span className="text-error-600" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </legend>
      <div
        role="radiogroup"
        aria-labelledby={label ? groupId : undefined}
        aria-describedby={
          error ? `${groupId}-error` : helper ? `${groupId}-helper` : undefined
        }
        className={cn(
          'flex gap-3',
          direction === 'column' ? 'flex-col' : 'flex-row flex-wrap',
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'inline-flex min-h-[44px] cursor-pointer items-center gap-3 py-1',
              option.disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <span className="relative inline-flex h-5 w-5 shrink-0">
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={value === option.value}
                disabled={option.disabled}
                onChange={() => onValueChange(option.value)}
                aria-invalid={error ? true : undefined}
                className={cn(
                  'peer focus-visible:ring-primary-500/30 h-5 w-5 cursor-pointer appearance-none rounded-full border transition-[border-color,box-shadow,background-color] duration-200 ease-out focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed',
                  value === option.value
                    ? 'border-primary-500 bg-white'
                    : 'border-neutral-300 bg-white',
                  error && 'border-error-500 focus-visible:ring-error-500',
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 scale-50 rounded-full opacity-0 transition-all duration-200 peer-checked:scale-100 peer-checked:opacity-100',
                  error ? 'bg-error-500' : 'bg-primary-500',
                )}
              />
            </span>
            <span className="text-sm text-neutral-800">{option.label}</span>
          </label>
        ))}
      </div>
      {helper && !error && (
        <p id={`${groupId}-helper`} className="text-sm text-neutral-500">
          {helper}
        </p>
      )}
      {error && (
        <p
          id={`${groupId}-error`}
          role="alert"
          className="text-error-600 flex items-start gap-1.5 text-sm"
        >
          {error}
        </p>
      )}
    </fieldset>
  )
}

export type { RadioGroupProps, RadioOption }
