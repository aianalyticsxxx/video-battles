import { useState, useRef, useEffect } from 'react'
import { useBattleStore } from '../../stores/battle'

interface ChatProps {
  onSendMessage: (text: string) => void
}

export function Chat({ onSendMessage }: ChatProps) {
  const [message, setMessage] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messages = useBattleStore((state) => state.messages)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = message.trim()
    if (!text) return
    onSendMessage(text)
    setMessage('')
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4 flex flex-col h-80">
      <h3 className="text-white font-semibold mb-3">Chat</h3>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-2 mb-3">
        {messages.length === 0 ? (
          <p className="text-gray-500 text-sm text-center">No messages yet</p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="text-sm">
              <span className="text-primary-400 font-medium">
                {msg.sender.username}:
              </span>{' '}
              <span className="text-gray-300">{msg.text}</span>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          maxLength={500}
          className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-primary-500"
        />
        <button
          type="submit"
          disabled={!message.trim()}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium"
        >
          Send
        </button>
      </form>
    </div>
  )
}
