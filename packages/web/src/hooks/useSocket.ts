import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuthStore } from '../stores/auth'
import { useBattleStore } from '../stores/battle'

export function useSocket(battleId: string | undefined) {
  const socketRef = useRef<Socket | null>(null)
  const token = useAuthStore((state) => state.token)
  const updateBalance = useAuthStore((state) => state.updateBalance)

  const {
    setBattleState,
    updateScore,
    addParticipant,
    removeParticipant,
    addMessage,
    setTimeRemaining,
    setBattleStarted,
    setBattleEnded,
    reset,
  } = useBattleStore()

  useEffect(() => {
    if (!battleId || !token) return

    const socket = io({
      autoConnect: false,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      console.log('Socket connected')
      socket.emit('battle:join', { battleId, token })
    })

    socket.on('battle:state', (data) => {
      setBattleState(data)
    })

    socket.on('battle:started', () => {
      setBattleStarted()
    })

    socket.on('battle:ended', (data) => {
      setBattleEnded(data.winner)
    })

    socket.on('battle:tick', (data) => {
      setTimeRemaining(data.timeRemaining)
    })

    socket.on('score:update', (data) => {
      updateScore(data.team, data.points)
    })

    socket.on('gift:received', (data) => {
      // Gift animation could be triggered here
      console.log('Gift received:', data)
    })

    socket.on('participant:joined', (data) => {
      addParticipant(data)
    })

    socket.on('participant:left', (data) => {
      removeParticipant(data.userId)
    })

    socket.on('chat:message', (data) => {
      addMessage(data)
    })

    socket.on('balance:update', (data) => {
      updateBalance(data.balance)
    })

    socket.on('error', (data) => {
      console.error('Socket error:', data.message)
    })

    socket.connect()

    return () => {
      socket.emit('battle:leave')
      socket.disconnect()
      reset()
    }
  }, [battleId, token])

  const sendGift = useCallback((giftTypeId: string, recipientId: string) => {
    socketRef.current?.emit('gift:send', { giftTypeId, recipientId })
  }, [])

  const sendChat = useCallback((text: string) => {
    socketRef.current?.emit('chat:send', { text })
  }, [])

  return { sendGift, sendChat }
}
