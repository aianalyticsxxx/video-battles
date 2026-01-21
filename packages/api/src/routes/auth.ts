import { Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { query, queryOne } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'
import type { User, UserWithPassword } from '../types/index.js'

const router = Router()

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  username: z.string().min(3).max(50),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
})

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, username } = registerSchema.parse(req.body)

    // Check if user exists
    const existing = await queryOne<User>(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    )

    if (existing) {
      res.status(400).json({ success: false, error: 'Email or username already taken' })
      return
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const user = await queryOne<User>(
      `INSERT INTO users (email, password_hash, username)
       VALUES ($1, $2, $3)
       RETURNING id, email, username, avatar_url, coin_balance, created_at, updated_at`,
      [email, passwordHash, username]
    )

    // Generate JWT
    const token = jwt.sign(
      { userId: user!.id, email: user!.email },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
    )

    res.status(201).json({
      success: true,
      data: { user, token },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: error.errors[0].message })
      return
    }
    console.error('Register error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body)

    // Find user
    const user = await queryOne<UserWithPassword>(
      `SELECT id, email, username, avatar_url, coin_balance, password_hash, created_at, updated_at
       FROM users WHERE email = $1`,
      [email]
    )

    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid email or password' })
      return
    }

    // Check password
    const validPassword = await bcrypt.compare(password, user.passwordHash)

    if (!validPassword) {
      res.status(401).json({ success: false, error: 'Invalid email or password' })
      return
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
    )

    // Remove password from response
    const { passwordHash: _, ...userWithoutPassword } = user

    res.json({
      success: true,
      data: { user: userWithoutPassword, token },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: error.errors[0].message })
      return
    }
    console.error('Login error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await queryOne<User>(
      `SELECT id, email, username, avatar_url, coin_balance, created_at, updated_at
       FROM users WHERE id = $1`,
      [req.user!.userId]
    )

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' })
      return
    }

    res.json({ success: true, data: user })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

export default router
