import { Server as HttpServer } from 'http'
import { Server } from 'socket.io'
import { setupBattleSocket, startBattleTimer } from './battle.js'

let io: Server

export function initSocket(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
    },
  })

  setupBattleSocket(io)

  return io
}

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.IO not initialized')
  }
  return io
}

export { startBattleTimer }
