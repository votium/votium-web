import { Check } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { CandidatePhoto } from './CandidatePhoto'
import type { BallotCandidate } from '../types/voting.types'

interface Props {
  candidate: BallotCandidate
  selected: boolean
  disabled: boolean
  onSelect: () => void
}

export function CandidateCard({
  candidate,
  selected,
  disabled,
  onSelect,
}: Props) {
  const position = candidate.position.trim()

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'group relative flex h-full w-full max-w-60 flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition-colors',
        'focus-visible:ring-ring focus-visible:ring-offset-ring-offset focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-60',
        selected
          ? 'border-primary-500 bg-primary-50/40'
          : 'hover:border-primary-300 border-neutral-200 hover:bg-neutral-50',
      )}
    >
      <span className="relative block aspect-[4/5] w-full overflow-hidden bg-neutral-100">
        <CandidatePhoto photoUrl={candidate.photoUrl} name={candidate.name} />
        {selected && (
          <span className="bg-primary-500 absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full text-white ring-2 ring-white">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </span>

      <span className="flex w-full flex-col gap-1 p-4">
        <span
          title={candidate.name}
          className="line-clamp-2 min-h-10 text-[15px] leading-5 font-semibold break-words text-neutral-900"
        >
          {candidate.name}
        </span>
        <span
          title={position || undefined}
          className="line-clamp-2 min-h-10 text-sm leading-5 break-words text-neutral-600"
        >
          {position}
        </span>
      </span>
    </button>
  )
}
