import type { GuideTextSegment } from '../types'

export interface GuideTextProps {
  segments: GuideTextSegment[]
}

export function GuideText({ segments }: GuideTextProps) {
  return (
    <>
      {segments.map((segment, index) => {
        if (segment.tone === 'strong') {
          return <strong key={index}>{segment.text}</strong>
        }
        if (segment.tone === 'highlight') {
          return (
            <span
              key={index}
              className="bg-accent-50 text-accent-800 rounded-sm px-0.5"
            >
              {segment.text}
            </span>
          )
        }
        return <span key={index}>{segment.text}</span>
      })}
    </>
  )
}
