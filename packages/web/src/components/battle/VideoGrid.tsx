import {
  LiveKitRoom,
  VideoTrack,
  useTracks,
  useParticipants,
} from '@livekit/components-react'
import { Track } from 'livekit-client'
import '@livekit/components-styles'

interface VideoGridProps {
  token: string
  serverUrl: string
}

function ParticipantVideo({ identity }: { identity: string }) {
  const tracks = useTracks([Track.Source.Camera])
  const track = tracks.find((t) => t.participant.identity === identity)

  if (!track) {
    return (
      <div className="w-full h-full bg-gray-800 flex items-center justify-center">
        <span className="text-gray-500">Connecting...</span>
      </div>
    )
  }

  return <VideoTrack trackRef={track} className="w-full h-full object-cover" />
}

function VideoGridInner() {
  const participants = useParticipants()

  if (participants.length === 0) {
    return (
      <div className="w-full h-full bg-gray-800 flex items-center justify-center">
        <span className="text-gray-500">Waiting for streamers...</span>
      </div>
    )
  }

  return (
    <div
      className={`grid gap-2 w-full h-full ${
        participants.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
      }`}
    >
      {participants.map((p) => (
        <div key={p.identity} className="relative rounded-lg overflow-hidden bg-gray-800">
          <ParticipantVideo identity={p.identity} />
          <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-1 rounded text-sm text-white">
            {p.name || p.identity}
          </div>
        </div>
      ))}
    </div>
  )
}

export function VideoGrid({ token, serverUrl }: VideoGridProps) {
  if (!token || !serverUrl) {
    return (
      <div className="w-full aspect-video bg-gray-800 rounded-xl flex items-center justify-center">
        <span className="text-gray-500">Video streaming not configured</span>
      </div>
    )
  }

  return (
    <div className="w-full aspect-video bg-gray-900 rounded-xl overflow-hidden">
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect={true}
        video={true}
        audio={true}
      >
        <VideoGridInner />
      </LiveKitRoom>
    </div>
  )
}
