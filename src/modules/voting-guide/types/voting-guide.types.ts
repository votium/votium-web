export type GuideTextTone = 'normal' | 'strong' | 'highlight'

export interface GuideTextSegment {
  text: string
  tone?: GuideTextTone
}

export type GuideStepState = 'draft' | 'active' | 'published'

export interface GuideStep {
  id: string
  order: number
  title: string
  description: GuideTextSegment[]
  image?: {
    src: string
    alt: string
  }
}

export interface GuideConcept {
  id: string
  title: string
  state: GuideStepState
  description: GuideTextSegment[]
}
