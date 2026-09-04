import { cn } from '@/shared/utils/cn'
import { FileUp } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

interface FileInputProps extends Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'type'
> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  multiple?: boolean
  maxSizeBytes?: number
  onFilesChange?: (files: FileList | null) => void
  containerClassName?: string
}

export function FileInput({
  id,
  label,
  helper,
  error,
  required,
  multiple = false,
  maxSizeBytes,
  accept,
  disabled,
  className,
  containerClassName,
  onChange,
  onFilesChange,
  ...rest
}: FileInputProps) {
  const autoId = useId()
  const inputId = id ?? `file-${autoId}`
  const [sizeError, setSizeError] = useState<string | null>(null)
  const describedById =
    (error ?? sizeError)
      ? `${inputId}-error`
      : helper
        ? `${inputId}-helper`
        : undefined

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    onChange?.(event)
    onFilesChange?.(files)

    if (maxSizeBytes !== undefined && files) {
      const tooLarge = Array.from(files).find(
        (file) => file.size > maxSizeBytes,
      )
      if (tooLarge) {
        const mb = Math.round(maxSizeBytes / (1024 * 1024))
        setSizeError(
          `File "${tooLarge.name}" exceeds the maximum size of ${mb} MB.`,
        )
      } else {
        setSizeError(null)
      }
    }
  }

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-neutral-700"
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
      <div
        className={cn(
          'flex items-center justify-center rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center transition-[border-color,box-shadow] duration-200 ease-out',
          'focus-within:border-primary-500 focus-within:ring-primary-500/30 focus-within:ring-2',
          disabled && 'cursor-not-allowed opacity-60',
          (error ?? sizeError) &&
            'border-error-500 focus-within:border-error-500 focus-within:ring-error-500',
          className,
        )}
      >
        <div className="flex flex-col items-center gap-2">
          <span aria-hidden="true" className="text-neutral-400">
            <FileUp className="h-6 w-6" />
          </span>
          <label
            htmlFor={inputId}
            className="cursor-pointer text-sm text-neutral-700"
          >
            <span className="text-primary-500 font-medium">Choose files</span>
            {' or drag and drop'}
          </label>
          <span className="text-xs text-neutral-500">
            {accept ? `Accepted: ${accept}` : 'Any file type'}
          </span>
        </div>
        <input
          id={inputId}
          type="file"
          multiple={multiple}
          accept={accept}
          disabled={disabled}
          aria-invalid={(error ?? sizeError) ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          onChange={handleChange}
          className="sr-only"
          {...rest}
        />
      </div>
      {helper && !error && !sizeError && (
        <p id={`${inputId}-helper`} className="text-sm text-neutral-500">
          {helper}
        </p>
      )}
      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-error-600 flex items-start gap-1.5 text-sm"
        >
          {error}
        </p>
      )}
      {!error && sizeError && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-error-600 flex items-start gap-1.5 text-sm"
        >
          {sizeError}
        </p>
      )}
    </div>
  )
}

export type { FileInputProps }
