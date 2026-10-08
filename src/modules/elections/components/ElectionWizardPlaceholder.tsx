import { Note } from '@/shared/components/ui'
import type { ElectionWizardStep } from '../types'

interface ElectionWizardPlaceholderProps {
  step: ElectionWizardStep
  stepNumber: number
  totalSteps: number
}

/** Marcador de los pasos cuyo guardado remoto todavía no está disponible. */
export function ElectionWizardPlaceholder({
  step,
  stepNumber,
  totalSteps,
}: ElectionWizardPlaceholderProps) {
  return (
    <div className="space-y-4">
      <Note variant="info" title="Paso no disponible todavía">
        {step.description} Este paso se habilitará en una tarea posterior, con
        su propio guardado independiente.
      </Note>
      <p className="text-sm text-neutral-600">
        Paso {stepNumber} de {totalSteps}. Usa “Atrás” para volver al paso
        anterior.
      </p>
    </div>
  )
}

export type { ElectionWizardPlaceholderProps }
