# Video Battles

TikTok-style live streaming battle platform where users compete for viewer gifts.

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Stripe account (for payments)
- LiveKit Cloud account (for video streaming)

### Setup

1. **Clone and install dependencies**

```bash
npm install
```

2. **Set up environment variables**

```bash
cp .env.example packages/api/.env
```

Edit `packages/api/.env` with your credentials:

- Get Stripe keys from https://dashboard.stripe.com/test/apikeys
- Get LiveKit keys from https://cloud.livekit.io (free tier: 50k minutes/month)

3. **Start the database**

```bash
npm run db:up
```

4. **Start development servers**

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3000

## Architecture

```
video-battles/
├── packages/
│   ├── api/          # Node.js + Express + Socket.IO backend
│   └── web/          # React + Vite frontend
├── docker/
│   └── postgres/     # Database initialization
└── docker-compose.yml
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Zustand
- **Backend**: Node.js, Express, Socket.IO, TypeScript
- **Database**: PostgreSQL, Redis
- **Video**: LiveKit
- **Payments**: Stripe

## Features (MVP)

- [x] User authentication (email/password)
- [x] Coin purchases via Stripe
- [x] Create/join battle lobbies
- [x] 1v1 live video streaming
- [x] Real-time gift sending
- [x] Score tracking
- [x] 5-minute battle timer
- [x] Winner determination

## Future Features

- [ ] Team battles (2v2, 3v3, 5v5)
- [ ] Power-ups & sabotages
- [ ] Leaderboards
- [ ] Social features (follow/unfollow)
- [ ] Chat during battles
- [ ] Gift animations

## License

MIT
