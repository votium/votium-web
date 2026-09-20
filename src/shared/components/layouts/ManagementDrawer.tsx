import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '@/shared/hooks/useAuth'
import { cn } from '@/shared/utils/cn'
import { getManagementNav } from './management-nav'
import { SidebarNav } from './SidebarNav'

interface ManagementDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ManagementDrawer({
  open,
  onOpenChange,
}: ManagementDrawerProps) {
  const { user } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previouslyFocused = useRef<HTMLElement | null>(null)
  const skipFocusRestore = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      previouslyFocused.current = document.activeElement as HTMLElement | null
      skipFocusRestore.current = false
      dialog.showModal()
      document.body.style.overflow = 'hidden'
      closeButtonRef.current?.focus()
    }

    return () => {
      if (!dialog.open) return
      dialog.close()
      document.body.style.overflow = ''
      if (skipFocusRestore.current) {
        document.getElementById('main-content')?.focus({ preventScroll: true })
      } else if (previouslyFocused.current) {
        previouslyFocused.current.focus()
      }
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleCancel = (event: Event) => {
      event.preventDefault()
      onOpenChange(false)
    }

    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onOpenChange])

  useEffect(() => {
    if (!open) return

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
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    if (!dialog) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return

      const focusableElements = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusableElements.length === 0) {
        event.preventDefault()
        return
      }

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      id="management-drawer"
      aria-label="Menú de navegación"
      aria-modal="true"
      className={cn(
        'fixed inset-y-0 left-0 m-0 h-full max-h-none w-80 max-w-[85%] rounded-l-none rounded-r-lg border border-neutral-200 bg-white p-0 shadow-lg backdrop:bg-neutral-950/50',
        'hidden open:flex open:flex-col',
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2">
        <p className="text-sm font-semibold text-neutral-900">Navegación</p>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Cerrar menú"
          className="focus-visible:ring-primary-500 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600 focus-visible:ring-2 focus-visible:outline-none"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <SidebarNav
          nav={getManagementNav(user?.role)}
          ariaLabel="Navegación de gestión"
          onNavigate={() => {
            skipFocusRestore.current = true
            onOpenChange(false)
          }}
        />
      </div>
    </dialog>
  )
}
