import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { initDatabase } from './db/index.js'
import { initSocket, getIO, startBattleTimer } from './socket/index.js'
import authRoutes from './routes/auth.js'
import battlesRoutes from './routes/battles.js'
import coinsRoutes from './routes/coins.js'
import giftsRoutes from './routes/gifts.js'
import { authMiddleware } from './middleware/auth.js'
import { queryOne } from './db/index.js'
import type { Battle } from './types/index.js'

const app = express()
const httpServer = createServer(app)

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
)

// Parse JSON (except for Stripe webhook)
app.use((req, res, next) => {
  if (req.path === '/api/coins/webhook') {
    next()
  } else {
    express.json()(req, res, next)
  }
})

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/battles', battlesRoutes)
app.use('/api/coins', coinsRoutes)
app.use('/api/gifts', giftsRoutes)

// Start battle endpoint (needs socket access)
app.post('/api/battles/:id/start', authMiddleware, async (req, res) => {
  try {
    const battle = await queryOne<Battle>(
      'SELECT * FROM battles WHERE id = $1',
      [req.params.id]
    )

    if (!battle) {
      res.status(404).json({ success: false, error: 'Battle not found' })
      return
    }

    if (battle.createdBy !== req.user!.userId) {
      res.status(403).json({ success: false, error: 'Only the creator can start the battle' })
      return
    }

    if (battle.status !== 'lobby') {
      res.status(400).json({ success: false, error: 'Battle has already started' })
      return
    }

    // Start the timer
    startBattleTimer(getIO(), req.params.id, battle.durationSeconds)

    // Notify all participants
    getIO().to(req.params.id).emit('battle:started', {
      battleId: req.params.id,
      durationSeconds: battle.durationSeconds,
    })

    res.json({ success: true, data: { message: 'Battle started' } })
  } catch (error) {
    console.error('Start battle error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Unhandled error:', err)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
)

const PORT = process.env.PORT || 3000

async function start() {
  try {
    await initDatabase()
    initSocket(httpServer)

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()
