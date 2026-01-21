import { Server, Socket } from 'socket.io'
import { pool, queryOne, query } from '../db/index.js'
import { createRoomToken, getLiveKitUrl } from '../services/livekit.js'
import type {
  Battle,
  BattleParticipant,
  BattleScore,
  User,
} from '../types/index.js'

// Raw DB types (snake_case from database)
interface GiftTypeRaw {
  id: string
  name: string
  icon_url: string | null
  coin_cost: number
  base_points: number
}

interface AuthenticatedSocket extends Socket {
  userId?: string
  battleId?: string
}

// Active battle timers
const battleTimers: Map<string, NodeJS.Timeout> = new Map()

export function setupBattleSocket(io: Server) {
  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log('Client connected:', socket.id)

    // Join battle room
    socket.on('battle:join', async (data: { battleId: string; token: string }) => {
      try {
        // Verify token and get user
        const jwt = await import('jsonwebtoken')
        const decoded = jwt.default.verify(
          data.token,
          process.env.JWT_SECRET || 'dev-secret'
        ) as { userId: string }

        socket.userId = decoded.userId
        socket.battleId = data.battleId

        // Get user info
        const user = await queryOne<User>(
          'SELECT id, username, avatar_url FROM users WHERE id = $1',
          [decoded.userId]
        )

        if (!user) {
          socket.emit('error', { message: 'User not found' })
          return
        }

        // Get battle
        const battle = await queryOne<Battle>(
          'SELECT * FROM battles WHERE id = $1',
          [data.battleId]
        )

        if (!battle) {
          socket.emit('error', { message: 'Battle not found' })
          return
        }

        // Join socket room
        socket.join(data.battleId)

        // Get participant info
        const participant = await queryOne<BattleParticipant>(
          'SELECT * FROM battle_participants WHERE battle_id = $1 AND user_id = $2',
          [data.battleId, decoded.userId]
        )

        // Get current state
        const participants = await query<BattleParticipant & { username: string }>(
          `SELECT bp.*, u.username, u.avatar_url
           FROM battle_participants bp
           JOIN users u ON bp.user_id = u.id
           WHERE bp.battle_id = $1`,
          [data.battleId]
        )

        const scores = await query<BattleScore>(
          'SELECT * FROM battle_scores WHERE battle_id = $1',
          [data.battleId]
        )

        // Generate LiveKit token if streamer
        let livekitToken: string | null = null
        const livekitUrl = getLiveKitUrl()

        if (participant?.role === 'streamer' && livekitUrl) {
          livekitToken = await createRoomToken(
            `battle-${data.battleId}`,
            user.username,
            user.id,
            true
          )
        } else if (livekitUrl) {
          // Viewer token (can't publish)
          livekitToken = await createRoomToken(
            `battle-${data.battleId}`,
            user.username,
            user.id,
            false
          )
        }

        // Calculate time remaining if battle is live
        let timeRemaining = battle.durationSeconds
        if (battle.status === 'live' && battle.startedAt) {
          const elapsed = Math.floor(
            (Date.now() - new Date(battle.startedAt).getTime()) / 1000
          )
          timeRemaining = Math.max(0, battle.durationSeconds - elapsed)
        }

        // Send current state
        socket.emit('battle:state', {
          battle,
          participants,
          scores,
          livekitToken,
          livekitUrl,
          timeRemaining,
        })

        // Notify others
        socket.to(data.battleId).emit('participant:joined', {
          id: participant?.id,
          oderId: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          team: participant?.team,
          role: participant?.role || 'viewer',
        })

        console.log(`User ${user.username} joined battle ${data.battleId}`)
      } catch (error) {
        console.error('Battle join error:', error)
        socket.emit('error', { message: 'Failed to join battle' })
      }
    })

    // Leave battle
    socket.on('battle:leave', () => {
      if (socket.battleId) {
        socket.leave(socket.battleId)
        socket.to(socket.battleId).emit('participant:left', {
          oderId: socket.userId,
        })
        socket.battleId = undefined
      }
    })

    // Send gift
    socket.on(
      'gift:send',
      async (data: { giftTypeId: string; recipientId: string }) => {
        if (!socket.userId || !socket.battleId) {
          socket.emit('error', { message: 'Not in a battle' })
          return
        }

        const client = await pool.connect()

        try {
          await client.query('BEGIN')

          // Get battle
          const battleResult = await client.query(
            'SELECT * FROM battles WHERE id = $1',
            [socket.battleId]
          )
          const battle = battleResult.rows[0]

          if (!battle || battle.status !== 'live') {
            socket.emit('error', { message: 'Battle is not live' })
            await client.query('ROLLBACK')
            return
          }

          // Get gift type
          const giftResult = await client.query(
            'SELECT * FROM gift_types WHERE id = $1',
            [data.giftTypeId]
          )
          const giftType: GiftTypeRaw = giftResult.rows[0]

          if (!giftType) {
            socket.emit('error', { message: 'Invalid gift type' })
            await client.query('ROLLBACK')
            return
          }

          // Get sender balance
          const senderResult = await client.query(
            'SELECT coin_balance FROM users WHERE id = $1 FOR UPDATE',
            [socket.userId]
          )
          const sender = senderResult.rows[0]

          if (sender.coin_balance < giftType.coin_cost) {
            socket.emit('error', { message: 'Insufficient coins' })
            await client.query('ROLLBACK')
            return
          }

          // Get recipient team
          const recipientResult = await client.query(
            'SELECT team FROM battle_participants WHERE battle_id = $1 AND user_id = $2 AND role = $3',
            [socket.battleId, data.recipientId, 'streamer']
          )
          const recipient = recipientResult.rows[0]

          if (!recipient) {
            socket.emit('error', { message: 'Recipient not found' })
            await client.query('ROLLBACK')
            return
          }

          // Deduct coins from sender
          await client.query(
            'UPDATE users SET coin_balance = coin_balance - $1 WHERE id = $2',
            [giftType.coin_cost, socket.userId]
          )

          // Record gift_sent transaction
          await client.query(
            `INSERT INTO coin_transactions (user_id, amount, type, reference_id)
             VALUES ($1, $2, 'gift_sent', $3)`,
            [-giftType.coin_cost, socket.userId, data.recipientId]
          )

          // Create gift record
          const giftRecord = await client.query(
            `INSERT INTO gifts (battle_id, sender_id, recipient_id, gift_type_id, coin_value, points_awarded)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
              socket.battleId,
              socket.userId,
              data.recipientId,
              data.giftTypeId,
              giftType.coin_cost,
              giftType.base_points,
            ]
          )

          // Update team score
          await client.query(
            `UPDATE battle_scores
             SET points = points + $1, updated_at = NOW()
             WHERE battle_id = $2 AND team = $3`,
            [giftType.base_points, socket.battleId, recipient.team]
          )

          // Get updated scores
          const scoresResult = await client.query(
            'SELECT * FROM battle_scores WHERE battle_id = $1',
            [socket.battleId]
          )

          // Get sender info for broadcast
          const senderInfoResult = await client.query(
            'SELECT username, avatar_url FROM users WHERE id = $1',
            [socket.userId]
          )
          const senderInfo = senderInfoResult.rows[0]

          await client.query('COMMIT')

          // Broadcast to all in battle
          io.to(socket.battleId).emit('gift:received', {
            gift: giftRecord.rows[0],
            giftType,
            sender: {
              id: socket.userId,
              username: senderInfo.username,
              avatarUrl: senderInfo.avatar_url,
            },
            recipientId: data.recipientId,
          })

          // Broadcast score update
          for (const score of scoresResult.rows) {
            io.to(socket.battleId).emit('score:update', {
              team: score.team,
              points: score.points,
              delta: score.team === recipient.team ? giftType.base_points : 0,
            })
          }

          // Update sender's balance in their socket
          socket.emit('balance:update', {
            balance: sender.coin_balance - giftType.coin_cost,
          })
        } catch (error) {
          await client.query('ROLLBACK')
          console.error('Gift send error:', error)
          socket.emit('error', { message: 'Failed to send gift' })
        } finally {
          client.release()
        }
      }
    )

    // Chat message
    socket.on('chat:send', async (data: { text: string }) => {
      if (!socket.userId || !socket.battleId) {
        socket.emit('error', { message: 'Not in a battle' })
        return
      }

      const text = data.text.trim().slice(0, 500)
      if (!text) return

      try {
        // Get user info
        const user = await queryOne<User>(
          'SELECT username, avatar_url FROM users WHERE id = $1',
          [socket.userId]
        )

        // Store message
        const result = await pool.query(
          `INSERT INTO battle_messages (battle_id, sender_id, text)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [socket.battleId, socket.userId, text]
        )

        // Broadcast
        io.to(socket.battleId).emit('chat:message', {
          id: result.rows[0].id,
          sender: {
            id: socket.userId,
            username: user?.username,
            avatarUrl: user?.avatarUrl,
          },
          text,
          timestamp: result.rows[0].created_at,
        })
      } catch (error) {
        console.error('Chat error:', error)
      }
    })

    // Disconnect
    socket.on('disconnect', () => {
      if (socket.battleId) {
        socket.to(socket.battleId).emit('participant:left', {
          oderId: socket.userId,
        })
      }
      console.log('Client disconnected:', socket.id)
    })
  })
}

// Start battle timer
export function startBattleTimer(io: Server, battleId: string, durationSeconds: number) {
  let timeRemaining = durationSeconds

  const timer = setInterval(async () => {
    timeRemaining--

    io.to(battleId).emit('battle:tick', { timeRemaining })

    if (timeRemaining <= 0) {
      clearInterval(timer)
      battleTimers.delete(battleId)
      await endBattle(io, battleId)
    }
  }, 1000)

  battleTimers.set(battleId, timer)
}

// End battle
async function endBattle(io: Server, battleId: string) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // Get scores
    const scoresResult = await client.query(
      'SELECT * FROM battle_scores WHERE battle_id = $1',
      [battleId]
    )

    const scores: Record<string, number> = {}
    for (const row of scoresResult.rows) {
      scores[row.team] = row.points
    }

    // Determine winner
    let winnerTeam: 'A' | 'B' | null = null
    if (scores.A > scores.B) {
      winnerTeam = 'A'
    } else if (scores.B > scores.A) {
      winnerTeam = 'B'
    }

    // Update battle
    await client.query(
      `UPDATE battles SET status = 'ended', ended_at = NOW(), winner_team = $1 WHERE id = $2`,
      [winnerTeam, battleId]
    )

    await client.query('COMMIT')

    // Broadcast
    io.to(battleId).emit('battle:ended', {
      battleId,
      winner: winnerTeam,
      scores,
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('End battle error:', error)
  } finally {
    client.release()
  }
}
