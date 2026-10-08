import { Check } from 'lucide-react'
import { Progress } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import type { ElectionWizardStep } from '../types'

interface ElectionWizardStepperProps {
  steps: readonly ElectionWizardStep[]
  currentIndex: number
}

function stepState(index: number, currentIndex: number) {
  if (index < currentIndex) return 'done' as const
  if (index === currentIndex) return 'current' as const
  return 'pending' as const
}

/**
 * Indicador de pasos lineal y no interactivo: la navegación del wizard es
 * exclusiva de sus botones. El estado nunca depende solo del color (ícono de
 * verificación + texto para lectores de pantalla).
 */
export function ElectionWizardStepper({
  steps,
  currentIndex,
}: ElectionWizardStepperProps) {
  const total = steps.length
  const progress = Math.round(((currentIndex + 1) / total) * 100)

  return (
    <div className="space-y-4">
      <Progress
        value={progress}
        label="Progreso de la creación de la elección"
        showValue={false}
      />
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => {
          const state = stepState(index, currentIndex)
          return (
            <li
              key={step.id}
              aria-current={state === 'current' ? 'step' : undefined}
              className={cn(
                'flex items-start gap-3 rounded-lg border p-3',
                state === 'current'
                  ? 'border-primary-300 bg-primary-50'
                  : 'border-neutral-200 bg-white',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  state === 'done' && 'bg-success-600 text-white',
                  state === 'current' && 'bg-primary-500 text-white',
                  state === 'pending' && 'bg-neutral-100 text-neutral-600',
                )}
              >
                {state === 'done' ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-neutral-900">
                  {step.title}
                </span>
                <span className="block text-xs text-neutral-600">
                  Paso {index + 1} de {total}
                  <span className="sr-only">
                    {state === 'done'
                      ? ' — completado'
                      : state === 'current'
                        ? ' — paso actual'
                        : ' — pendiente'}
                  </span>
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export type { ElectionWizardStepperProps }
