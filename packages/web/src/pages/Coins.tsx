import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Header } from '../components/layout/Header'
import { api } from '../api/client'
import { useAuthStore } from '../stores/auth'
import type { CoinPack } from '../types'

export function CoinsPage() {
  const [packs, setPacks] = useState<CoinPack[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [purchasingPack, setPurchasingPack] = useState<string | null>(null)
  const [searchParams] = useSearchParams()
  const user = useAuthStore((state) => state.user)

  const success = searchParams.get('success')
  const canceled = searchParams.get('canceled')

  useEffect(() => {
    api
      .getCoinPacks()
      .then(setPacks)
      .catch(console.error)
      .finally(() => setIsLoading(false))
  }, [])

  // Refresh balance after successful purchase
  useEffect(() => {
    if (success) {
      api.getBalance().then(({ balance }) => {
        useAuthStore.getState().updateBalance(balance)
      })
    }
  }, [success])

  const handlePurchase = async (packId: string) => {
    setPurchasingPack(packId)
    try {
      const { url } = await api.purchaseCoins(packId)
      if (url) {
        window.location.href = url
      }
    } catch (error) {
      console.error('Purchase failed:', error)
      setPurchasingPack(null)
    }
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-2">Buy Coins</h1>
        <p className="text-gray-400 mb-8">
          Use coins to send gifts and support your favorite streamers
        </p>

        {/* Status messages */}
        {success && (
          <div className="bg-green-500/20 border border-green-500 text-green-400 px-4 py-3 rounded-lg mb-6">
            🎉 Purchase successful! Your coins have been added.
          </div>
        )}

        {canceled && (
          <div className="bg-yellow-500/20 border border-yellow-500 text-yellow-400 px-4 py-3 rounded-lg mb-6">
            Purchase was canceled. No charges were made.
          </div>
        )}

        {/* Current balance */}
        {user && (
          <div className="bg-gray-800 rounded-xl p-6 mb-8">
            <p className="text-gray-400 mb-1">Your Balance</p>
            <p className="text-4xl font-bold text-yellow-400">
              🪙 {user.coinBalance.toLocaleString()}
            </p>
          </div>
        )}

        {/* Coin packs */}
        {isLoading ? (
          <div className="text-center text-gray-400 py-12">Loading packs...</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="bg-gray-800 rounded-xl p-6 hover:bg-gray-750 transition-colors"
              >
                <div className="text-center mb-4">
                  <span className="text-5xl">🪙</span>
                  <p className="text-3xl font-bold text-white mt-2">
                    {pack.coins.toLocaleString()}
                  </p>
                  <p className="text-gray-400">coins</p>
                </div>

                <button
                  onClick={() => handlePurchase(pack.id)}
                  disabled={purchasingPack === pack.id || !user}
                  className="w-full bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white py-3 rounded-lg font-semibold"
                >
                  {purchasingPack === pack.id
                    ? 'Redirecting...'
                    : pack.priceFormatted}
                </button>
              </div>
            ))}
          </div>
        )}

        {!user && (
          <p className="text-center text-gray-400 mt-8">
            Please log in to purchase coins.
          </p>
        )}
      </main>
    </div>
  )
}
