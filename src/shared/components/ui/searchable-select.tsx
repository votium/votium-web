import { cn } from '@/shared/utils/cn'
import { useClickOutside } from '@/shared/hooks/useClickOutside'
import { Check } from 'lucide-react'
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Skeleton } from './skeleton'

interface SearchableSelectOption {
  value: string
  label: string
  disabled?: boolean
  [key: string]: unknown
}

interface SearchableSelectProps {
  options: SearchableSelectOption[]
  value: string | null
  onValueChange: (value: string | null) => void
  label?: ReactNode
  placeholder?: string
  emptyText?: string
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  disabled?: boolean
  loading?: boolean
  filterFn?: (option: SearchableSelectOption, query: string) => boolean
  className?: string
}

const defaultFilter = (
  option: SearchableSelectOption,
  query: string,
): boolean => option.label.toLowerCase().includes(query.trim().toLowerCase())

export function SearchableSelect({
  options,
  value,
  onValueChange,
  label,
  placeholder = 'Select an option...',
  emptyText = 'No results found',
  helper,
  error,
  required,
  disabled = false,
  loading = false,
  filterFn = defaultFilter,
  className,
}: SearchableSelectProps) {
  const autoId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const activeOptionRef = useRef<HTMLLIElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)

  const listboxId = `searchable-listbox-${autoId}`
  const labelId = `searchable-label-${autoId}`
  const inputId = `searchable-input-${autoId}`
  const describedById = error
    ? `${inputId}-error`
    : helper
      ? `${inputId}-helper`
      : undefined

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value) ?? null,
    [options, value],
  )

  const filteredOptions = useMemo(() => {
    if (loading) return []
    return options.filter((option) => filterFn(option, query))
  }, [options, query, filterFn, loading])

  useClickOutside(rootRef, () => setOpen(false), open && !disabled)

  const openListbox = () => {
    if (disabled || loading) return
    setOpen(true)
  }

  const closeListbox = () => {
    setOpen(false)
    setActiveIndex(-1)
    setQuery('')
  }

  const commitSelection = (option: SearchableSelectOption) => {
    onValueChange(option.value)
    closeListbox()
  }

  const handleInputFocus = () => {
    if (selectedOption && !query) {
      setQuery(selectedOption.label)
    }
    openListbox()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        openListbox()
        setActiveIndex((prev) =>
          prev < (disabled ? -1 : filteredOptions.length - 1) ? prev + 1 : prev,
        )
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : prev))
        break
      case 'Home':
        event.preventDefault()
        if (open) setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        if (open && filteredOptions.length > 0) {
          setActiveIndex(filteredOptions.length - 1)
        }
        break
      case 'Enter':
        event.preventDefault()
        if (open && activeIndex >= 0 && filteredOptions[activeIndex]) {
          commitSelection(filteredOptions[activeIndex])
        }
        break
      case 'Escape':
        event.preventDefault()
        closeListbox()
        break
      case 'Tab':
        closeListbox()
        break
      default:
        openListbox()
    }
  }

  const activeOptionId =
    open && activeIndex >= 0 && filteredOptions[activeIndex]
      ? `searchable-option-${autoId}-${activeIndex}`
      : undefined

  useEffect(() => {
    if (open && activeIndex >= 0) {
      activeOptionRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [open, activeIndex])

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          id={labelId}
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
      <div ref={rootRef} className="relative">
        <div className="relative">
          <input
            id={inputId}
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-haspopup="listbox"
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedById}
            aria-required={required || undefined}
            aria-disabled={disabled || undefined}
            autoComplete="off"
            value={selectedOption && !query ? selectedOption.label : query}
            placeholder={placeholder}
            disabled={disabled}
            onFocus={handleInputFocus}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(-1)
              openListbox()
            }}
            onKeyDown={handleKeyDown}
            className={cn(
              'focus-visible:border-primary-500 focus-visible:ring-primary-500 h-11 w-full rounded-md border bg-white px-3 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 ease-out placeholder:text-neutral-600 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:opacity-60',
              error &&
                'border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500',
            )}
          />
          {loading && (
            <span
              aria-hidden="true"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400"
            >
              <Skeleton variant="circle" width={16} height={16} />
            </span>
          )}
        </div>

        {open && (
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={label ? labelId : inputId}
            className={cn(
              'absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-neutral-200 bg-white p-1 shadow-md',
            )}
          >
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <li key={i} aria-hidden="true" className="px-3 py-2">
                  <Skeleton variant="text" width="100%" height={14} />
                </li>
              ))
            ) : filteredOptions.length === 0 ? (
              <li role="status" className="px-3 py-2 text-sm text-neutral-600">
                {emptyText}
              </li>
            ) : (
              filteredOptions.map((option, index) => {
                const optionId = `searchable-option-${autoId}-${index}`
                const isActive = index === activeIndex
                const isSelected = option.value === value
                return (
                  // Keyboard selection is handled by the combobox input
                  // per the WAI-ARIA combobox pattern.
                  // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                  <li
                    key={option.value}
                    id={optionId}
                    ref={isActive ? activeOptionRef : undefined}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onMouseEnter={() => {
                      if (!option.disabled) setActiveIndex(index)
                    }}
                    onClick={() => {
                      if (!option.disabled) commitSelection(option)
                    }}
                    className={cn(
                      'min-h-[44px] cursor-pointer rounded px-3 py-2 text-sm text-neutral-800',
                      isActive && 'bg-primary-50 text-primary-900',
                      isSelected && 'font-medium',
                      option.disabled &&
                        'cursor-not-allowed text-neutral-400 hover:bg-transparent',
                    )}
                  >
                    {option.label}
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="text-primary-500 ml-2 inline h-3.5 w-3.5"
                      />
                    )}
                  </li>
                )
              })
            )}
          </ul>
        )}
      </div>
      {helper && !error && (
        <p id={`${inputId}-helper`} className="text-sm text-neutral-600">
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
    </div>
  )
}

export type { SearchableSelectProps, SearchableSelectOption }
