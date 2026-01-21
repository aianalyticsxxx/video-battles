import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { VideoGrid } from '../components/battle/VideoGrid'
import { ScoreBoard } from '../components/battle/ScoreBoard'
import { GiftPicker } from '../components/gifts/GiftPicker'
import { Chat } from '../components/battle/Chat'
import { useSocket } from '../hooks/useSocket'
import { useBattleStore } from '../stores/battle'
import { useAuthStore } from '../stores/auth'
import { api } from '../api/client'

export function BattlePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState('')

  const { sendGift, sendChat } = useSocket(id)
  const { battle, participants, livekitToken, livekitUrl } = useBattleStore()
  const user = useAuthStore((state) => state.user)

  const isCreator = battle?.createdBy === user?.id
  const canStart =
    isCreator &&
    battle?.status === 'lobby' &&
    participants.filter((p) => p.role === 'streamer').length >= 2

  useEffect(() => {
    if (!user) {
      navigate('/login')
    }
  }, [user, navigate])

  const handleStartBattle = async () => {
    if (!id) return
    setIsStarting(true)
    setError('')

    try {
      await api.startBattle(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start battle')
    } finally {
      setIsStarting(false)
    }
  }

  if (!id) {
    return <div>Invalid battle ID</div>
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container mx-auto px-4 py-6">
        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-400 px-4 py-2 rounded mb-4">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content - Video + Scoreboard */}
          <div className="lg:col-span-2 space-y-4">
            {/* Scoreboard */}
            <ScoreBoard />

            {/* Video Grid */}
            {livekitToken && livekitUrl ? (
              <VideoGrid token={livekitToken} serverUrl={livekitUrl} />
            ) : (
              <div className="w-full aspect-video bg-gray-800 rounded-xl flex items-center justify-center">
                <div className="text-center">
                  <p className="text-gray-400 mb-2">
                    {battle?.status === 'lobby'
                      ? 'Waiting for battle to start...'
                      : 'Connecting to stream...'}
                  </p>
                  {battle?.status === 'lobby' && (
                    <p className="text-gray-500 text-sm">
                      {participants.filter((p) => p.role === 'streamer').length} / 2
                      streamers ready
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Start button for creator */}
            {canStart && (
              <button
                onClick={handleStartBattle}
                disabled={isStarting}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-3 rounded-lg font-bold text-lg"
              >
                {isStarting ? 'Starting...' : '🎬 Start Battle'}
              </button>
            )}

            {battle?.status === 'lobby' && !canStart && isCreator && (
              <p className="text-center text-gray-400">
                Waiting for an opponent to join...
              </p>
            )}
          </div>

          {/* Sidebar - Gifts + Chat */}
          <div className="space-y-4">
            {/* Participant list */}
            <div className="bg-gray-800 rounded-xl p-4">
              <h3 className="text-white font-semibold mb-3">Participants</h3>
              <div className="space-y-2">
                {participants.length === 0 ? (
                  <p className="text-gray-500 text-sm">Loading...</p>
                ) : (
                  participants.map((p) => (
                    <div
                      key={p.userId}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            p.team === 'A' ? 'bg-battle-teamA' : 'bg-battle-teamB'
                          }`}
                        />
                        <span className="text-gray-300">{p.username}</span>
                      </div>
                      <span
                        className={`text-xs px-2 py-0.5 rounded ${
                          p.role === 'streamer'
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-gray-700 text-gray-400'
                        }`}
                      >
                        {p.role}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Gift Picker */}
            <GiftPicker onSendGift={sendGift} />

            {/* Chat */}
            <Chat onSendMessage={sendChat} />
          </div>
        </div>
      </main>
    </div>
  )
}
