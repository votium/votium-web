import { cn } from '@/shared/utils/cn'
import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './button'
import { Modal } from './modal'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  isLoading?: boolean
  loadingText?: string
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
  size?: 'sm' | 'md' | 'lg'
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  isLoading = false,
  loadingText = 'Working...',
  onConfirm,
  onCancel,
  size = 'md',
}: ConfirmDialogProps) {
  const handleCancel = () => {
    if (isLoading) return
    onCancel?.()
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (isLoading) return
        onOpenChange(next)
      }}
      title={title}
      size={size}
      role="alertdialog"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancel}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'primary'}
            onClick={() => void onConfirm()}
            isLoading={isLoading}
            loadingText={loadingText}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        {destructive && (
          <span aria-hidden="true" className="text-error-500 h-5 w-5 shrink-0">
            <AlertTriangle />
          </span>
        )}
        <div className={cn('min-w-0 text-sm text-neutral-600')}>
          {description}
        </div>
      </div>
    </Modal>
  )
}

export type { ConfirmDialogProps }
