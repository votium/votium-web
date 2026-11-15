// components/CandidateCard.tsx
import { type BallotCandidate } from '../types/voting.types'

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
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={selected ? 'card card--selected' : 'card'}
    >
      {candidate.photoUrl && <img src={candidate.photoUrl} alt="" />}
      <strong>{candidate.name}</strong>
      {candidate.position && <small>{candidate.position}</small>}
    </button>
  )
}
