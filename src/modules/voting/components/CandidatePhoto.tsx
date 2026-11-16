import { useState } from 'react'
import { User } from 'lucide-react'
import { cn } from '@/shared/utils/cn'

const PLACEHOLDER_SRC = '/images/candidate-placeholder.svg'

type FailureStage = 'photo' | 'placeholder'

interface PhotoFailure {
  src: string
  stage: FailureStage
}

interface CandidatePhotoProps {
  photoUrl: string | null
  name: string
  className?: string
}

export function CandidatePhoto({
  photoUrl,
  name,
  className,
}: CandidatePhotoProps) {
  const src = photoUrl?.trim() ?? ''
  const [failure, setFailure] = useState<PhotoFailure | null>(null)

  const photoFailed = failure?.stage === 'photo' && failure.src === src
  const placeholderFailed =
    failure?.stage === 'placeholder' && failure.src === src

  if ((!src || photoFailed) && placeholderFailed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'flex h-full w-full items-center justify-center bg-neutral-100 text-neutral-400',
          className,
        )}
      >
        <User className="h-16 w-16" strokeWidth={1.25} />
      </span>
    )
  }

  if (!src || photoFailed) {
    return (
      <img
        src={PLACEHOLDER_SRC}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        onError={() => setFailure({ src, stage: 'placeholder' })}
        className={cn('h-full w-full object-cover', className)}
      />
    )
  }

  return (
    <img
      src={src}
      alt={`Fotografía de ${name}`}
      loading="lazy"
      decoding="async"
      onError={() => setFailure({ src, stage: 'photo' })}
      className={cn('h-full w-full object-cover', className)}
    />
  )
}

export type { CandidatePhotoProps }
