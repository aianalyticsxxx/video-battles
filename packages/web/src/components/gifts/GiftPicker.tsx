import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import { useBattleStore } from '../../stores/battle'
import type { GiftType } from '../../types'

interface GiftPickerProps {
  onSendGift: (giftTypeId: string, recipientId: string) => void
}

export function GiftPicker({ onSendGift }: GiftPickerProps) {
  const [gifts, setGifts] = useState<GiftType[]>([])
  const [selectedGift, setSelectedGift] = useState<string | null>(null)
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null)
  const user = useAuthStore((state) => state.user)
  const { participants, battle } = useBattleStore()

  const streamers = participants.filter((p) => p.role === 'streamer')

  useEffect(() => {
    api.getGiftTypes().then(setGifts).catch(console.error)
  }, [])

  const handleSend = () => {
    if (!selectedGift || !selectedRecipient) return

    const gift = gifts.find((g) => g.id === selectedGift)
    if (!gift || !user || user.coinBalance < gift.coinCost) return

    onSendGift(selectedGift, selectedRecipient)
    setSelectedGift(null)
  }

  const selectedGiftData = gifts.find((g) => g.id === selectedGift)
  const canAfford = selectedGiftData
    ? (user?.coinBalance || 0) >= selectedGiftData.coinCost
    : true

  if (battle?.status !== 'live') {
    return null
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h3 className="text-white font-semibold mb-3">Send a Gift</h3>

      {/* Recipient selection */}
      <div className="mb-4">
        <p className="text-gray-400 text-sm mb-2">Select a streamer:</p>
        <div className="flex flex-wrap gap-2">
          {streamers.map((streamer) => (
            <button
              key={streamer.userId}
              onClick={() => setSelectedRecipient(streamer.userId)}
              className={`px-3 py-1 rounded-full text-sm ${
                selectedRecipient === streamer.userId
                  ? streamer.team === 'A'
                    ? 'bg-battle-teamA text-white'
                    : 'bg-battle-teamB text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {streamer.username}
            </button>
          ))}
        </div>
      </div>

      {/* Gift selection */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {gifts.map((gift) => (
          <button
            key={gift.id}
            onClick={() => setSelectedGift(gift.id)}
            disabled={(user?.coinBalance || 0) < gift.coinCost}
            className={`p-2 rounded-lg flex flex-col items-center transition-all ${
              selectedGift === gift.id
                ? 'bg-primary-600 ring-2 ring-primary-400'
                : 'bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
          >
            <span className="text-2xl mb-1">
              {gift.name === 'Rose' && '🌹'}
              {gift.name === 'Heart' && '❤️'}
              {gift.name === 'Star' && '⭐'}
              {gift.name === 'Crown' && '👑'}
              {gift.name === 'Diamond' && '💎'}
              {gift.name === 'Rocket' && '🚀'}
              {gift.name === 'Castle' && '🏰'}
            </span>
            <span className="text-xs text-gray-300">{gift.name}</span>
            <span className="text-xs text-yellow-400">🪙 {gift.coinCost}</span>
          </button>
        ))}
      </div>

      {/* Send button */}
      <button
        onClick={handleSend}
        disabled={!selectedGift || !selectedRecipient || !canAfford}
        className="w-full bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-2 rounded-lg font-semibold"
      >
        {!selectedRecipient
          ? 'Select a streamer'
          : !selectedGift
          ? 'Select a gift'
          : !canAfford
          ? 'Not enough coins'
          : `Send ${selectedGiftData?.name} (🪙 ${selectedGiftData?.coinCost})`}
      </button>
    </div>
  )
}
