import { Router } from 'express'
import { query } from '../db/index.js'
import type { GiftType } from '../types/index.js'

const router = Router()

// List gift types
router.get('/types', async (_req, res) => {
  try {
    const gifts = await query<GiftType>(
      'SELECT * FROM gift_types ORDER BY coin_cost ASC'
    )

    res.json({ success: true, data: gifts })
  } catch (error) {
    console.error('List gifts error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

export default router
