import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { api } from '../api/client'
import { useAuthStore } from '../stores/auth'
import type { Battle } from '../types'

export function BattlesPage() {
  const [battles, setBattles] = useState<Battle[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const user = useAuthStore((state) => state.user)
  const navigate = useNavigate()

  useEffect(() => {
    loadBattles()
  }, [])

  const loadBattles = async () => {
    try {
      const data = await api.listBattles()
      setBattles(data)
    } catch (error) {
      console.error('Failed to load battles:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateBattle = async () => {
    if (!user) {
      navigate('/login')
      return
    }

    setIsCreating(true)
    try {
      const battle = await api.createBattle()
      navigate(`/battle/${battle.id}`)
    } catch (error) {
      console.error('Failed to create battle:', error)
    } finally {
      setIsCreating(false)
    }
  }

  const handleJoinBattle = async (battleId: string) => {
    if (!user) {
      navigate('/login')
      return
    }

    try {
      await api.joinBattle(battleId)
      navigate(`/battle/${battleId}`)
    } catch (error) {
      console.error('Failed to join battle:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-white">Active Battles</h1>
          <button
            onClick={handleCreateBattle}
            disabled={isCreating}
            className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg font-semibold"
          >
            {isCreating ? 'Creating...' : '+ Create Battle'}
          </button>
        </div>

        {isLoading ? (
          <div className="text-center text-gray-400 py-12">Loading battles...</div>
        ) : battles.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400 mb-4">No active battles right now</p>
            <button
              onClick={handleCreateBattle}
              className="text-primary-400 hover:underline"
            >
              Create the first battle!
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {battles.map((battle) => (
              <div
                key={battle.id}
                className="bg-gray-800 rounded-xl p-6 hover:bg-gray-750 transition-colors"
              >
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      battle.status === 'live'
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}
                  >
                    {battle.status === 'live' ? '🔴 LIVE' : '⏳ Lobby'}
                  </span>
                  <span className="text-gray-400 text-sm">{battle.mode}</span>
                </div>

                <p className="text-gray-300 mb-2">
                  Created by{' '}
                  <span className="text-white font-medium">
                    {battle.creatorUsername || 'Unknown'}
                  </span>
                </p>

                <p className="text-gray-500 text-sm mb-4">
                  {battle.participantCount || 0} participants
                </p>

                <button
                  onClick={() => handleJoinBattle(battle.id)}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-lg font-medium"
                >
                  {battle.status === 'live' ? 'Watch Battle' : 'Join Battle'}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
