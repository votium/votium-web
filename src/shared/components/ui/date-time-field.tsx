import { cn } from '@/shared/utils/cn'
import type {
  ChangeEventHandler,
  ComponentPropsWithRef,
  ReactNode,
} from 'react'
import { Field } from './field'

type DateTimeInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue'
>

interface DateTimeFieldProps {
  /** Base id: genera `${id}-date` (fecha) y `${id}-time` (hora). */
  id?: string
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  /** Valor del input de fecha en formato `YYYY-MM-DD`. */
  dateValue?: string
  /** Valor del input de hora en formato `HH:mm`. */
  timeValue?: string
  onDateChange?: (value: string) => void
  onTimeChange?: (value: string) => void
  /**
   * Props adicionales de cada input. Su `onChange` se combina con
   * `onDateChange` / `onTimeChange`, de modo que admite el spread de
   * `register(...)` de React Hook Form sin perder el control del valor.
   */
  dateProps?: DateTimeInputProps
  timeProps?: DateTimeInputProps
  /** Clases extra aplicadas a los dos inputs del grupo. */
  className?: string
  containerClassName?: string
}

const baseInputClasses =
  'h-11 w-full rounded-md border bg-white px-3 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60'

function inputClasses(error: ReactNode, className?: string): string {
  return cn(
    baseInputClasses,
    error &&
      'border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500',
    className,
  )
}

/**
 * Campo compuesto de fecha y hora con un único grupo etiquetado. El `label`
 * visible nombra al input de fecha y el de hora se nombra con un `label`
 * visualmente oculto, de modo que ambos controles tienen nombre accesible sin
 * duplicar el nombre accesible del grupo.
 */
export function DateTimeField({
  id,
  label,
  helper,
  error,
  required,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  dateProps,
  timeProps,
  className,
  containerClassName,
}: DateTimeFieldProps) {
  const baseId = id ?? 'datetime'
  const dateId = `${baseId}-date`
  const timeId = `${baseId}-time`
  const describedById = error
    ? `${baseId}-error`
    : helper
      ? `${baseId}-helper`
      : undefined

  const {
    onChange: datePropsOnChange,
    ref: dateRef,
    ...restDateProps
  } = dateProps ?? {}
  const {
    onChange: timePropsOnChange,
    ref: timeRef,
    ...restTimeProps
  } = timeProps ?? {}

  const handleDateChange: ChangeEventHandler<HTMLInputElement> = (event) => {
    onDateChange?.(event.target.value)
    datePropsOnChange?.(event)
  }

  const handleTimeChange: ChangeEventHandler<HTMLInputElement> = (event) => {
    onTimeChange?.(event.target.value)
    timePropsOnChange?.(event)
  }

  return (
    <Field
      id={baseId}
      label={label}
      htmlFor={dateId}
      helper={helper}
      error={error}
      required={required}
      className={containerClassName}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          id={dateId}
          ref={dateRef}
          type="date"
          value={dateValue ?? ''}
          onChange={handleDateChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          className={inputClasses(error, className)}
          {...restDateProps}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={timeId} className="sr-only">
            Hora
          </label>
          <input
            id={timeId}
            ref={timeRef}
            type="time"
            value={timeValue ?? ''}
            onChange={handleTimeChange}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedById}
            aria-required={required || undefined}
            className={inputClasses(error, className)}
            {...restTimeProps}
          />
        </div>
      </div>
    </Field>
  )
}

export type { DateTimeFieldProps }
