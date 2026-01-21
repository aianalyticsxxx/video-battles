export interface User {
  id: string
  email: string
  username: string
  avatarUrl: string | null
  coinBalance: number
  createdAt: Date
  updatedAt: Date
}

export interface UserWithPassword extends User {
  passwordHash: string
}

export interface Battle {
  id: string
  status: 'lobby' | 'live' | 'ended'
  mode: '1v1' | '2v2' | '3v3' | '5v5'
  durationSeconds: number
  createdBy: string
  startedAt: Date | null
  endedAt: Date | null
  winnerTeam: 'A' | 'B' | null
  createdAt: Date
}

export interface BattleParticipant {
  id: string
  battleId: string
  userId: string
  team: 'A' | 'B'
  role: 'streamer' | 'viewer'
  livekitToken: string | null
  joinedAt: Date
}

export interface BattleScore {
  id: string
  battleId: string
  team: 'A' | 'B'
  points: number
  updatedAt: Date
}

export interface GiftType {
  id: string
  name: string
  iconUrl: string | null
  coinCost: number
  basePoints: number
}

export interface Gift {
  id: string
  battleId: string
  senderId: string
  recipientId: string
  giftTypeId: string
  coinValue: number
  pointsAwarded: number
  createdAt: Date
}

export interface CoinTransaction {
  id: string
  userId: string
  amount: number
  type: 'purchase' | 'gift_sent' | 'gift_received'
  stripePaymentId: string | null
  referenceId: string | null
  createdAt: Date
}

export interface BattleMessage {
  id: string
  battleId: string
  senderId: string
  text: string
  createdAt: Date
}

// API Response types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// JWT Payload
export interface JwtPayload {
  userId: string
  email: string
}
