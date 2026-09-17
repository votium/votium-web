import { cn } from '@/shared/utils/cn'
import { FileUp } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { Field } from './field'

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
  sizeErrorMessage?: (fileName: string, maxMb: number) => string
  onFilesChange?: (files: FileList | null) => void
  containerClassName?: string
  ctaText?: ReactNode
  dragText?: ReactNode
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${bytes} B`
}

export function FileInput({
  id,
  label,
  helper,
  error,
  required,
  multiple = false,
  maxSizeBytes,
  sizeErrorMessage,
  accept,
  disabled,
  className,
  containerClassName,
  onChange,
  onFilesChange,
  ctaText = 'Choose files',
  dragText = 'or drag and drop',
  ...rest
}: FileInputProps) {
  const autoId = useId()
  const inputId = id ?? `file-${autoId}`
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)
  const [sizeError, setSizeError] = useState<string | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const describedById =
    (error ?? sizeError)
      ? `${inputId}-error`
      : helper
        ? `${inputId}-helper`
        : undefined

  const handleFiles = (files: FileList) => {
    setSelectedFiles(Array.from(files))
    onFilesChange?.(files)

    if (maxSizeBytes !== undefined && files.length > 0) {
      const tooLarge = Array.from(files).find(
        (file) => file.size > maxSizeBytes,
      )
      if (tooLarge) {
        const mb = Math.round(maxSizeBytes / (1024 * 1024))
        setSizeError(
          sizeErrorMessage?.(tooLarge.name, mb) ??
            `File "${tooLarge.name}" exceeds the maximum size of ${mb} MB.`,
        )
      } else {
        setSizeError(null)
      }
    } else {
      setSizeError(null)
    }
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange?.(event)
    handleFiles(event.target.files ?? new DataTransfer().files)
  }

  const applyDroppedFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || !inputRef.current) return
    const transfer = new DataTransfer()
    for (const file of files) transfer.items.add(file)
    inputRef.current.files = transfer.files
    inputRef.current.dispatchEvent(
      new Event('change', { bubbles: true, cancelable: true }),
    )
  }

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
    dragDepthRef.current = 0
    setIsDragging(false)
    applyDroppedFiles(event.dataTransfer.files)
  }

  const hasError = Boolean(error ?? sizeError)

  return (
    <Field
      id={inputId}
      label={label}
      helper={helper}
      error={error ?? sizeError}
      required={required}
      className={containerClassName}
    >
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-disabled={disabled || undefined}
        className={cn(
          'flex min-h-28 flex-col items-center justify-center rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center transition-[border-color,box-shadow] duration-200 ease-out',
          'focus-within:border-primary-500 focus-within:ring-primary-500 focus-within:ring-2',
          isDragging &&
            'border-primary-500 bg-primary-50 ring-primary-500 ring-2',
          disabled && 'cursor-not-allowed opacity-60',
          hasError &&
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
            className={cn(
              'text-sm text-neutral-700',
              disabled && 'pointer-events-none',
            )}
          >
            <span className="text-primary-500 font-medium">{ctaText}</span>
            {dragText && <span> {dragText}</span>}
          </label>
          <span className="text-xs text-neutral-600">
            {accept ? `Accepted: ${accept}` : 'Any file type'}
          </span>
          {selectedFiles.length > 0 && (
            <ul className="mt-1 flex max-w-full flex-col items-center gap-0.5">
              {selectedFiles.map((file) => (
                <li
                  key={`${file.name}-${file.lastModified}`}
                  className="max-w-full truncate text-xs text-neutral-700"
                >
                  {file.name} · {formatBytes(file.size)}
                </li>
              ))}
            </ul>
          )}
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple={multiple}
          accept={accept}
          disabled={disabled}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={describedById}
          aria-required={required || undefined}
          onChange={handleChange}
          className="sr-only"
          {...rest}
        />
      </div>
    </Field>
  )
}

export type { FileInputProps }
