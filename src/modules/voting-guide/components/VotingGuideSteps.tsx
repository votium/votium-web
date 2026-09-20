import type { GuideStep } from '../types'
import { Stepper } from '@/shared/components/ui/stepper'
import { GuideText } from './GuideText'

export interface VotingGuideStepsProps {
  steps: GuideStep[]
}

export function VotingGuideSteps({ steps }: VotingGuideStepsProps) {
  if (steps.length === 0) {
    return null
  }

  const items = steps.map((step) => ({
    id: step.id,
    title: step.title,
    content: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-neutral-700">
          <GuideText segments={step.description} />
        </p>
        {step.image ? (
          <img
            src={step.image.src}
            alt={step.image.alt}
            className="mt-3 w-full max-w-md rounded-md"
          />
        ) : null}
      </div>
    ),
  }))

  return <Stepper idPrefix="voting-guide" items={items} />
}
