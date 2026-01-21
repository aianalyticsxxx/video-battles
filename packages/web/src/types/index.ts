export interface User {
  id: string
  email: string
  username: string
  avatarUrl: string | null
  coinBalance: number
  createdAt: string
  updatedAt: string
}

export interface Battle {
  id: string
  status: 'lobby' | 'live' | 'ended'
  mode: '1v1' | '2v2' | '3v3' | '5v5'
  durationSeconds: number
  createdBy: string
  startedAt: string | null
  endedAt: string | null
  winnerTeam: 'A' | 'B' | null
  createdAt: string
  creatorUsername?: string
  participantCount?: number
}

export interface BattleParticipant {
  id: string
  battleId: string
  userId: string
  team: 'A' | 'B'
  role: 'streamer' | 'viewer'
  livekitToken: string | null
  joinedAt: string
  username?: string
  avatarUrl?: string | null
}

export interface BattleScore {
  id: string
  battleId: string
  team: 'A' | 'B'
  points: number
  updatedAt: string
}

export interface GiftType {
  id: string
  name: string
  iconUrl: string | null
  coinCost: number
  basePoints: number
}

export interface ChatMessage {
  id: string
  sender: {
    id: string
    username: string
    avatarUrl: string | null
  }
  text: string
  timestamp: string
}

export interface CoinPack {
  id: string
  coins: number
  price: number
  priceFormatted: string
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}
