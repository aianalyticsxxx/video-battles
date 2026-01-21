# State Machine Diagrams

## 1. Battle State Machine

```
                    ┌─────────────┐
                    │   LOBBY     │
                    │             │
                    └──────┬──────┘
                           │
                           │ creator clicks "Start Battle"
                           │ (requires 2+ streamers)
                           ▼
                    ┌─────────────┐
          ┌────────│    LIVE     │────────┐
          │        │  (5 min)    │        │
          │        └──────┬──────┘        │
          │               │               │
    gifts add to          │ timer         │ viewers can
    team scores           │ counts down   │ send gifts
          │               │               │
          └───────────────┼───────────────┘
                          │
                          │ timer = 0
                          ▼
                    ┌─────────────┐
                    │   ENDED     │
                    │             │
                    │ winner_team │
                    └─────────────┘

States:
- lobby: Waiting for participants, creator can start
- live: Battle in progress, gifts count toward scores
- ended: Battle complete, winner determined
```

## 2. User Authentication Flow

```
┌─────────────┐     register     ┌─────────────┐
│ ANONYMOUS   │ ──────────────▶  │ REGISTERED  │
│             │                  │             │
└─────────────┘                  └──────┬──────┘
       │                                │
       │ login                          │ login
       │                                │
       ▼                                ▼
┌─────────────┐                  ┌─────────────┐
│AUTHENTICATED│ ◀────────────────│AUTHENTICATED│
│  (has JWT)  │                  │  (has JWT)  │
└──────┬──────┘                  └─────────────┘
       │
       │ logout / token expires
       ▼
┌─────────────┐
│ ANONYMOUS   │
└─────────────┘
```

## 3. Gift Sending Flow

```
┌─────────────┐
│   IDLE      │
│ (viewer in  │
│   battle)   │
└──────┬──────┘
       │
       │ select gift + recipient
       ▼
┌─────────────┐
│  SELECTED   │
│ gift + user │
└──────┬──────┘
       │
       │ click "Send"
       ▼
┌─────────────┐                    ┌─────────────┐
│  SENDING    │ ──── error ─────▶  │   ERROR     │
│             │                    │ show message│
└──────┬──────┘                    └─────────────┘
       │
       │ success
       ▼
┌─────────────┐
│  SUCCESS    │
│ - coins     │
│   deducted  │
│ - score     │
│   updated   │
│ - animation │
│   played    │
└──────┬──────┘
       │
       │ animation complete
       ▼
┌─────────────┐
│   IDLE      │
└─────────────┘
```

## 4. Coin Purchase Flow

```
┌─────────────┐
│  BROWSE     │
│  coin packs │
└──────┬──────┘
       │
       │ click "Buy"
       ▼
┌─────────────┐
│  REDIRECT   │──────────────────┐
│  to Stripe  │                  │
└──────┬──────┘                  │
       │                         │
       │ complete payment        │ cancel
       ▼                         ▼
┌─────────────┐           ┌─────────────┐
│   WEBHOOK   │           │  CANCELED   │
│  received   │           │  (no charge)│
└──────┬──────┘           └─────────────┘
       │
       │ credit coins
       ▼
┌─────────────┐
│  SUCCESS    │
│ balance     │
│ updated     │
└─────────────┘
```

## 5. WebSocket Connection Flow

```
┌─────────────┐
│DISCONNECTED │
└──────┬──────┘
       │
       │ navigate to /battle/:id
       ▼
┌─────────────┐
│ CONNECTING  │
│ socket.io   │
└──────┬──────┘
       │
       │ emit 'battle:join' with JWT
       ▼
┌─────────────┐                    ┌─────────────┐
│  JOINING    │ ──── error ─────▶  │   ERROR     │
│  battle     │                    │  (kick to   │
└──────┬──────┘                    │   /battles) │
       │                           └─────────────┘
       │ receive 'battle:state'
       ▼
┌─────────────┐
│  CONNECTED  │ ◀─────────────────┐
│  in battle  │                   │
└──────┬──────┘                   │
       │                          │
       │ disconnect               │ reconnect
       ▼                          │
┌─────────────┐                   │
│DISCONNECTED │ ──────────────────┘
└──────┬──────┘
       │
       │ leave battle / navigate away
       ▼
┌─────────────┐
│   CLEAN     │
│  (reset     │
│   store)    │
└─────────────┘
```

## 6. Battle Participant Flow

```
                              ┌─────────────┐
                              │  BROWSING   │
                              │   battles   │
                              └──────┬──────┘
                                     │
            ┌────────────────────────┼────────────────────────┐
            │                        │                        │
            │ click "Create"         │ click "Join"           │ click "Watch"
            ▼                        ▼                        ▼
     ┌─────────────┐          ┌─────────────┐          ┌─────────────┐
     │  CREATOR    │          │   JOINER    │          │   VIEWER    │
     │  (Team A    │          │  (Team B    │          │  (random    │
     │   streamer) │          │   streamer) │          │   team)     │
     └──────┬──────┘          └──────┬──────┘          └──────┬──────┘
            │                        │                        │
            │                        │                        │
            ▼                        ▼                        ▼
     ┌─────────────────────────────────────────────────────────────┐
     │                     IN BATTLE LOBBY                          │
     │                                                              │
     │  Streamers: can see their LiveKit token, ready to stream    │
     │  Viewers: waiting for battle to start                       │
     └───────────────────────────┬─────────────────────────────────┘
                                 │
                                 │ battle starts
                                 ▼
     ┌─────────────────────────────────────────────────────────────┐
     │                        IN BATTLE                             │
     │                                                              │
     │  Streamers: broadcasting video, receiving gifts             │
     │  Viewers: watching, sending gifts, chatting                 │
     └───────────────────────────┬─────────────────────────────────┘
                                 │
                                 │ battle ends
                                 ▼
     ┌─────────────────────────────────────────────────────────────┐
     │                      RESULTS SCREEN                          │
     │                                                              │
     │  Shows winner team, final scores                            │
     └─────────────────────────────────────────────────────────────┘
```

## 7. Real-time Score Update Flow

```
┌───────────────────────────────────────────────────────────────────┐
│                         VIEWER ACTION                              │
│                                                                    │
│   1. Select gift (e.g., Heart = 5 coins)                          │
│   2. Select streamer (e.g., User on Team B)                       │
│   3. Click "Send"                                                 │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────┐
│                       CLIENT SOCKET                                │
│                                                                    │
│   emit('gift:send', { giftTypeId, recipientId })                  │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────┐
│                       SERVER PROCESSING                            │
│                                                                    │
│   1. BEGIN TRANSACTION                                            │
│   2. Check sender has enough coins                                │
│   3. Deduct coins from sender                                     │
│   4. Record gift in database                                      │
│   5. Update team score (Team B += 5 points)                       │
│   6. COMMIT TRANSACTION                                           │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
┌────────────────────────────┐  ┌────────────────────────────┐
│     TO ALL IN BATTLE       │  │      TO SENDER ONLY        │
│                            │  │                            │
│ emit('gift:received', {    │  │ emit('balance:update', {   │
│   gift,                    │  │   balance: newBalance      │
│   giftType,                │  │ })                         │
│   sender,                  │  │                            │
│   recipientId              │  └────────────────────────────┘
│ })                         │
│                            │
│ emit('score:update', {     │
│   team: 'B',               │
│   points: 105,             │
│   delta: 5                 │
│ })                         │
└────────────────────────────┘
```

## 8. Battle Timer Flow

```
┌─────────────┐
│   START     │
│  (300 sec)  │
└──────┬──────┘
       │
       │ setInterval(1000ms)
       ▼
┌─────────────┐
│   TICK      │ ────────────────┐
│ emit to all │                 │
│ 'battle:    │                 │
│  tick'      │                 │
└──────┬──────┘                 │
       │                        │
       │ timeRemaining > 0      │ timeRemaining == 0
       │                        │
       └────────────────────────┤
                                │
                                ▼
                         ┌─────────────┐
                         │    END      │
                         │             │
                         │ - clear     │
                         │   interval  │
                         │ - calculate │
                         │   winner    │
                         │ - emit      │
                         │   'battle:  │
                         │    ended'   │
                         └─────────────┘
```
