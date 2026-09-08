import { Toaster } from 'sonner'

interface VotiumToasterProps {
  position?: 'top-right' | 'top-center' | 'bottom-center'
}

export function VotiumToaster({ position = 'top-right' }: VotiumToasterProps) {
  return (
    <Toaster
      position={position}
      richColors={false}
      closeButton
      toastOptions={{
        className: 'rounded-md border border-neutral-200 shadow-md',
        classNames: {
          toast: 'font-sans text-sm',
          title: 'font-medium text-neutral-900',
          description: 'text-neutral-600',
          success: '[&>svg]:text-success-500',
          error: '[&>svg]:text-error-500',
          warning: '[&>svg]:text-warning-500',
          info: '[&>svg]:text-info-500',
        },
      }}
    />
  )
}

export type { VotiumToasterProps }
