import { cn } from '@/shared/utils/cn'
import { useFocusTrap } from '@/shared/hooks/useFocusTrap'
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'auto'

type ModalRole = 'dialog' | 'alertdialog'

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  size?: ModalSize
  /** ARIA role of the underlying `<dialog>`; default `dialog`. */
  role?: ModalRole
  children: ReactNode
  footer?: ReactNode
  closeOnEscape?: boolean
  closeOnBackdrop?: boolean
  showCloseButton?: boolean
}

const sizeClasses: Record<ModalSize, string> = {
  sm: 'sm:max-w-[24rem]',
  md: 'sm:max-w-[28rem]',
  lg: 'sm:max-w-[32rem]',
  xl: 'sm:max-w-[42rem]',
  auto: 'w-auto sm:max-w-none',
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  size = 'md',
  role = 'dialog',
  children,
  footer,
  closeOnEscape = true,
  closeOnBackdrop = true,
  showCloseButton = true,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useFocusTrap(dialogRef, open, titleRef)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleCancel = (event: Event) => {
      event.preventDefault()
      if (closeOnEscape) onOpenChange(false)
    }

    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [open, closeOnEscape, onOpenChange])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      document.body.style.overflow = 'hidden'
    } else if (!open && dialog.open) {
      dialog.close()
      document.body.style.overflow = ''
    }

    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open || !closeOnBackdrop) return

    const handleMouseDown = (event: MouseEvent) => {
      const dialog = dialogRef.current
      if (!dialog) return
      const rect = dialog.getBoundingClientRect()
      const isInsideBox =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      if (!isInsideBox) onOpenChange(false)
    }

    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [open, closeOnBackdrop, onOpenChange])

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        'm-auto w-[calc(100%_-_2rem)] max-w-full rounded-lg border border-neutral-200 bg-white p-0 shadow-lg backdrop:bg-neutral-950/50 backdrop:backdrop-blur-sm',
        'hidden open:flex open:max-h-full open:flex-col',
        sizeClasses[size],
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-neutral-200 px-6 py-4">
        <div className="min-w-0">
          <h2
            id={titleId}
            ref={titleRef}
            tabIndex={-1}
            className="text-lg font-semibold text-neutral-900 focus:outline-none"
          >
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className="mt-0.5 text-sm text-neutral-600">
              {description}
            </p>
          )}
        </div>
        {showCloseButton && (
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close dialog"
            className="focus-visible:ring-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600 focus-visible:ring-2 focus-visible:outline-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="overflow-y-auto px-6 py-4">{children}</div>
      {footer && (
        <div className="flex flex-col-reverse gap-3 border-t border-neutral-200 px-6 py-4 sm:flex-row sm:justify-end">
          {footer}
        </div>
      )}
    </dialog>
  )
}

export type { ModalProps, ModalRole, ModalSize }
