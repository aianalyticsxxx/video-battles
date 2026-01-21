import { create } from 'zustand'
import type { Battle, BattleParticipant, BattleScore, ChatMessage } from '../types'

interface BattleState {
  battle: Battle | null
  participants: BattleParticipant[]
  scores: Record<'A' | 'B', number>
  messages: ChatMessage[]
  timeRemaining: number
  livekitToken: string | null
  livekitUrl: string | null

  setBattleState: (state: {
    battle: Battle
    participants: BattleParticipant[]
    scores: BattleScore[]
    livekitToken: string | null
    livekitUrl: string | null
    timeRemaining: number
  }) => void
  updateScore: (team: 'A' | 'B', points: number) => void
  addParticipant: (participant: BattleParticipant) => void
  removeParticipant: (userId: string) => void
  addMessage: (message: ChatMessage) => void
  setTimeRemaining: (time: number) => void
  setBattleStarted: () => void
  setBattleEnded: (winner: 'A' | 'B' | null) => void
  reset: () => void
}

const initialState = {
  battle: null,
  participants: [],
  scores: { A: 0, B: 0 },
  messages: [],
  timeRemaining: 0,
  livekitToken: null,
  livekitUrl: null,
}

export const useBattleStore = create<BattleState>((set) => ({
  ...initialState,

  setBattleState: (state) =>
    set({
      battle: state.battle,
      participants: state.participants,
      scores: {
        A: state.scores.find((s) => s.team === 'A')?.points || 0,
        B: state.scores.find((s) => s.team === 'B')?.points || 0,
      },
      livekitToken: state.livekitToken,
      livekitUrl: state.livekitUrl,
      timeRemaining: state.timeRemaining,
    }),

  updateScore: (team, points) =>
    set((state) => ({
      scores: { ...state.scores, [team]: points },
    })),

  addParticipant: (participant) =>
    set((state) => ({
      participants: [...state.participants, participant],
    })),

  removeParticipant: (userId) =>
    set((state) => ({
      participants: state.participants.filter((p) => p.userId !== userId),
    })),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages.slice(-99), message],
    })),

  setTimeRemaining: (time) => set({ timeRemaining: time }),

  setBattleStarted: () =>
    set((state) => ({
      battle: state.battle ? { ...state.battle, status: 'live' } : null,
    })),

  setBattleEnded: (winner) =>
    set((state) => ({
      battle: state.battle
        ? { ...state.battle, status: 'ended', winnerTeam: winner }
        : null,
    })),

  reset: () => set(initialState),
}))
