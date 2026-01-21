import { Router, raw } from 'express'
import Stripe from 'stripe'
import { queryOne, pool } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'
import type { CoinTransaction, User } from '../types/index.js'

const router = Router()

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
})

// Coin pack definitions
const COIN_PACKS = [
  { id: 'pack_100', coins: 100, price: 99 }, // $0.99
  { id: 'pack_500', coins: 500, price: 499 }, // $4.99
  { id: 'pack_1000', coins: 1000, price: 999 }, // $9.99
  { id: 'pack_5000', coins: 5000, price: 3999 }, // $39.99
]

// Get available coin packs
router.get('/packs', (_req, res) => {
  res.json({
    success: true,
    data: COIN_PACKS.map((pack) => ({
      ...pack,
      priceFormatted: `$${(pack.price / 100).toFixed(2)}`,
    })),
  })
})

// Get balance
router.get('/balance', authMiddleware, async (req, res) => {
  try {
    const user = await queryOne<User>(
      'SELECT coin_balance FROM users WHERE id = $1',
      [req.user!.userId]
    )

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' })
      return
    }

    res.json({ success: true, data: { balance: user.coinBalance } })
  } catch (error) {
    console.error('Get balance error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Get transaction history
router.get('/transactions', authMiddleware, async (req, res) => {
  try {
    const transactions = await pool.query<CoinTransaction>(
      `SELECT * FROM coin_transactions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user!.userId]
    )

    res.json({ success: true, data: transactions.rows })
  } catch (error) {
    console.error('Get transactions error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Create checkout session
router.post('/purchase', authMiddleware, async (req, res) => {
  try {
    const { packId } = req.body

    const pack = COIN_PACKS.find((p) => p.id === packId)
    if (!pack) {
      res.status(400).json({ success: false, error: 'Invalid pack ID' })
      return
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${pack.coins} Coins`,
              description: `Purchase ${pack.coins} coins for Video Battles`,
            },
            unit_amount: pack.price,
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: req.user!.userId,
        packId: pack.id,
        coins: pack.coins.toString(),
      },
      success_url: `${process.env.FRONTEND_URL}/coins?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/coins?canceled=true`,
    })

    res.json({ success: true, data: { url: session.url } })
  } catch (error) {
    console.error('Create checkout error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Stripe webhook
router.post(
  '/webhook',
  raw({ type: 'application/json' }),
  async (req, res) => {
    const sig = req.headers['stripe-signature']

    if (!sig) {
      res.status(400).json({ success: false, error: 'Missing signature' })
      return
    }

    try {
      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET || ''
      )

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session

        const { userId, coins, packId } = session.metadata || {}

        if (!userId || !coins) {
          console.error('Missing metadata in webhook')
          res.status(400).json({ success: false, error: 'Missing metadata' })
          return
        }

        const client = await pool.connect()

        try {
          await client.query('BEGIN')

          // Check for duplicate transaction
          const existing = await client.query(
            'SELECT id FROM coin_transactions WHERE stripe_payment_id = $1',
            [session.id]
          )

          if (existing.rows.length > 0) {
            await client.query('COMMIT')
            res.json({ received: true })
            return
          }

          // Credit coins
          await client.query(
            'UPDATE users SET coin_balance = coin_balance + $1 WHERE id = $2',
            [parseInt(coins), userId]
          )

          // Record transaction
          await client.query(
            `INSERT INTO coin_transactions (user_id, amount, type, stripe_payment_id)
             VALUES ($1, $2, 'purchase', $3)`,
            [userId, parseInt(coins), session.id]
          )

          await client.query('COMMIT')
          console.log(`Credited ${coins} coins to user ${userId}`)
        } catch (error) {
          await client.query('ROLLBACK')
          throw error
        } finally {
          client.release()
        }
      }

      res.json({ received: true })
    } catch (error) {
      console.error('Webhook error:', error)
      res.status(400).json({ success: false, error: 'Webhook error' })
    }
  }
)

export default router
