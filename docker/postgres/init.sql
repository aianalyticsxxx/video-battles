-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  avatar_url TEXT,
  coin_balance INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Coin transactions (audit trail)
CREATE TABLE coin_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  type VARCHAR(50) NOT NULL,
  stripe_payment_id VARCHAR(255),
  reference_id UUID,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Battles
CREATE TABLE battles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status VARCHAR(20) DEFAULT 'lobby',
  mode VARCHAR(10) DEFAULT '1v1',
  duration_seconds INTEGER DEFAULT 300,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  winner_team VARCHAR(1),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Battle participants
CREATE TABLE battle_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id UUID REFERENCES battles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  team VARCHAR(1) NOT NULL,
  role VARCHAR(20) DEFAULT 'viewer',
  livekit_token TEXT,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(battle_id, user_id)
);

-- Battle scores
CREATE TABLE battle_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id UUID REFERENCES battles(id) ON DELETE CASCADE,
  team VARCHAR(1) NOT NULL,
  points INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(battle_id, team)
);

-- Gift types (seeded)
CREATE TABLE gift_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  icon_url TEXT,
  coin_cost INTEGER NOT NULL,
  base_points INTEGER NOT NULL
);

-- Gifts sent
CREATE TABLE gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id UUID REFERENCES battles(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
  recipient_id UUID REFERENCES users(id) ON DELETE SET NULL,
  gift_type_id UUID REFERENCES gift_types(id) ON DELETE SET NULL,
  coin_value INTEGER NOT NULL,
  points_awarded INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Battle messages (chat)
CREATE TABLE battle_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id UUID REFERENCES battles(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
  text VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_battles_status ON battles(status);
CREATE INDEX idx_participants_battle ON battle_participants(battle_id);
CREATE INDEX idx_gifts_battle ON gifts(battle_id);
CREATE INDEX idx_transactions_user ON coin_transactions(user_id);
CREATE INDEX idx_messages_battle ON battle_messages(battle_id);

-- Seed gift types
INSERT INTO gift_types (name, icon_url, coin_cost, base_points) VALUES
  ('Rose', '/gifts/rose.svg', 1, 1),
  ('Heart', '/gifts/heart.svg', 5, 5),
  ('Star', '/gifts/star.svg', 10, 10),
  ('Crown', '/gifts/crown.svg', 50, 50),
  ('Diamond', '/gifts/diamond.svg', 100, 100),
  ('Rocket', '/gifts/rocket.svg', 500, 500),
  ('Castle', '/gifts/castle.svg', 1000, 1000);
