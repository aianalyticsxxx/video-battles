import { Router } from 'express'
import { z } from 'zod'
import { query, queryOne, pool } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'
import type { Battle, BattleParticipant, BattleScore, User } from '../types/index.js'

const router = Router()

const createBattleSchema = z.object({
  mode: z.enum(['1v1', '2v2', '3v3', '5v5']).default('1v1'),
  durationSeconds: z.number().min(60).max(1800).default(300),
})

// List active battles
router.get('/', async (_req, res) => {
  try {
    const battles = await query<Battle & { creatorUsername: string; participantCount: number }>(
      `SELECT b.*, u.username as creator_username,
              (SELECT COUNT(*) FROM battle_participants WHERE battle_id = b.id) as participant_count
       FROM battles b
       LEFT JOIN users u ON b.created_by = u.id
       WHERE b.status IN ('lobby', 'live')
       ORDER BY b.created_at DESC
       LIMIT 50`
    )

    res.json({ success: true, data: battles })
  } catch (error) {
    console.error('List battles error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Get battle details
router.get('/:id', async (req, res) => {
  try {
    const battle = await queryOne<Battle>(
      'SELECT * FROM battles WHERE id = $1',
      [req.params.id]
    )

    if (!battle) {
      res.status(404).json({ success: false, error: 'Battle not found' })
      return
    }

    const participants = await query<BattleParticipant & { username: string; avatarUrl: string | null }>(
      `SELECT bp.*, u.username, u.avatar_url
       FROM battle_participants bp
       JOIN users u ON bp.user_id = u.id
       WHERE bp.battle_id = $1`,
      [req.params.id]
    )

    const scores = await query<BattleScore>(
      'SELECT * FROM battle_scores WHERE battle_id = $1',
      [req.params.id]
    )

    res.json({
      success: true,
      data: { battle, participants, scores },
    })
  } catch (error) {
    console.error('Get battle error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Create battle
router.post('/', authMiddleware, async (req, res) => {
  const client = await pool.connect()

  try {
    const { mode, durationSeconds } = createBattleSchema.parse(req.body)

    await client.query('BEGIN')

    // Create battle
    const battleResult = await client.query(
      `INSERT INTO battles (mode, duration_seconds, created_by)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [mode, durationSeconds, req.user!.userId]
    )
    const battle = battleResult.rows[0]

    // Add creator as streamer on team A
    await client.query(
      `INSERT INTO battle_participants (battle_id, user_id, team, role)
       VALUES ($1, $2, 'A', 'streamer')`,
      [battle.id, req.user!.userId]
    )

    // Initialize scores for both teams
    await client.query(
      `INSERT INTO battle_scores (battle_id, team, points) VALUES ($1, 'A', 0), ($1, 'B', 0)`,
      [battle.id]
    )

    await client.query('COMMIT')

    res.status(201).json({ success: true, data: battle })
  } catch (error) {
    await client.query('ROLLBACK')
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: error.errors[0].message })
      return
    }
    console.error('Create battle error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  } finally {
    client.release()
  }
})

// Join battle
router.post('/:id/join', authMiddleware, async (req, res) => {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // Get battle
    const battleResult = await client.query(
      'SELECT * FROM battles WHERE id = $1 FOR UPDATE',
      [req.params.id]
    )
    const battle = battleResult.rows[0]

    if (!battle) {
      await client.query('ROLLBACK')
      res.status(404).json({ success: false, error: 'Battle not found' })
      return
    }

    if (battle.status !== 'lobby') {
      await client.query('ROLLBACK')
      res.status(400).json({ success: false, error: 'Battle has already started' })
      return
    }

    // Check if already joined
    const existingResult = await client.query(
      'SELECT id FROM battle_participants WHERE battle_id = $1 AND user_id = $2',
      [req.params.id, req.user!.userId]
    )

    if (existingResult.rows.length > 0) {
      await client.query('ROLLBACK')
      res.status(400).json({ success: false, error: 'Already joined this battle' })
      return
    }

    // Count streamers per team
    const countsResult = await client.query(
      `SELECT team, COUNT(*) as count
       FROM battle_participants
       WHERE battle_id = $1 AND role = 'streamer'
       GROUP BY team`,
      [req.params.id]
    )

    const counts: Record<string, number> = { A: 0, B: 0 }
    for (const row of countsResult.rows) {
      counts[row.team] = parseInt(row.count)
    }

    // Determine team and role
    const maxPerTeam = parseInt(battle.mode.split('v')[0])
    let team: 'A' | 'B'
    let role: 'streamer' | 'viewer'

    if (counts.B < maxPerTeam) {
      team = 'B'
      role = 'streamer'
    } else if (counts.A < maxPerTeam) {
      team = 'A'
      role = 'streamer'
    } else {
      // Both teams full, join as viewer
      team = Math.random() > 0.5 ? 'A' : 'B'
      role = 'viewer'
    }

    // Add participant
    await client.query(
      `INSERT INTO battle_participants (battle_id, user_id, team, role)
       VALUES ($1, $2, $3, $4)`,
      [req.params.id, req.user!.userId, team, role]
    )

    await client.query('COMMIT')

    res.json({ success: true, data: { team, role } })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Join battle error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  } finally {
    client.release()
  }
})

// Start battle (creator only)
router.post('/:id/start', authMiddleware, async (req, res) => {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // Get battle
    const battleResult = await client.query(
      'SELECT * FROM battles WHERE id = $1 FOR UPDATE',
      [req.params.id]
    )
    const battle = battleResult.rows[0]

    if (!battle) {
      await client.query('ROLLBACK')
      res.status(404).json({ success: false, error: 'Battle not found' })
      return
    }

    if (battle.created_by !== req.user!.userId) {
      await client.query('ROLLBACK')
      res.status(403).json({ success: false, error: 'Only the creator can start the battle' })
      return
    }

    if (battle.status !== 'lobby') {
      await client.query('ROLLBACK')
      res.status(400).json({ success: false, error: 'Battle has already started' })
      return
    }

    // Check both teams have at least one streamer
    const countsResult = await client.query(
      `SELECT team, COUNT(*) as count
       FROM battle_participants
       WHERE battle_id = $1 AND role = 'streamer'
       GROUP BY team`,
      [req.params.id]
    )

    const counts: Record<string, number> = { A: 0, B: 0 }
    for (const row of countsResult.rows) {
      counts[row.team] = parseInt(row.count)
    }

    if (counts.A === 0 || counts.B === 0) {
      await client.query('ROLLBACK')
      res.status(400).json({ success: false, error: 'Both teams need at least one streamer' })
      return
    }

    // Start battle
    await client.query(
      `UPDATE battles SET status = 'live', started_at = NOW() WHERE id = $1`,
      [req.params.id]
    )

    await client.query('COMMIT')

    res.json({ success: true, data: { message: 'Battle started' } })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Start battle error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  } finally {
    client.release()
  }
})

export default router
