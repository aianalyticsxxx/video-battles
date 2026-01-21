import { AccessToken } from 'livekit-server-sdk'

const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || ''
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || ''

export async function createRoomToken(
  roomName: string,
  participantName: string,
  participantId: string,
  canPublish: boolean
): Promise<string> {
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: participantId,
    name: participantName,
  })

  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish,
    canSubscribe: true,
  })

  return await token.toJwt()
}

export function getLiveKitUrl(): string {
  return process.env.LIVEKIT_URL || ''
}
