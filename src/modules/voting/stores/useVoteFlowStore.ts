import { create } from 'zustand'

type VoteFlowPhase = 'idle' | 'processing' | 'finished'

interface VoteFlowState {
  phase: VoteFlowPhase
  setPhase: (phase: VoteFlowPhase) => void
  reset: () => void
}

export const useVoteFlowStore = create<VoteFlowState>((set) => ({
  phase: 'idle',
  setPhase: (phase) => set({ phase }),
  reset: () => set({ phase: 'idle' }),
}))

export type { VoteFlowPhase }
