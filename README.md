# TicketVault - High-Concurrency Ticket Booking Engine

A high-throughput movie and concert seat reservation platform featuring real-time seat hold synchronization, two-tier concurrency control, FIFO waitlists with automated seat re-assignment, cryptographic QR pass generation, and visual venue layout building.

---

## 🏗️ Architecture & Tech Stack

- **Monorepo**: npm workspaces (`@ticket-booking/shared`, `@ticket-booking/api`, `@ticket-booking/web`)
- **Backend**: Node.js, Express, TypeScript, Prisma ORM
- **Database & Storage**: PostgreSQL 16 (Source of truth & ACID transactional confirmation), Redis 7 (Distributed locking, hold caching, and FIFO waitlist sorted sets)
- **Real-Time Engine**: Socket.io (WebSocket namespaces and show-scoped rooms)
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS with custom cinematic dark theme
- **Security & Integrity**: Argon2 password hashing, JWT Access + Refresh tokens with rotation, HMAC-SHA256 cryptographically signed QR tickets

---

## 🚀 Quick Setup & Installation

### Prerequisites
- Node.js >= 18.18.0
- npm >= 9.0.0
- Docker & Docker Compose (for local PostgreSQL and Redis)

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd "Ticket Booking System"
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the root workspace or configure environment variables accordingly:
```bash
cp .env.example .env
```

### 3. Start Infrastructure with Docker Compose
Start PostgreSQL and Redis:
```bash
docker compose up -d
```

### 4. Run Prisma Migrations & Seed Database
```bash
# Push database schema to PostgreSQL
npm run prisma:push --workspace=@ticket-booking/api

# Seed demo users, venues, layouts, events, and shows
npm run seed --workspace=@ticket-booking/api
```

### 5. Start Development Servers
Start both the backend API and frontend Vite application concurrently:
```bash
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000/api
- **API Health Check**: http://localhost:4000/api/health

---

## 🔐 Environment Variables (`.env.example`)

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | HTTP port for the Express backend API | `4000` |
| `NODE_ENV` | Application environment mode | `development` |
| `DATABASE_URL` | PostgreSQL connection string with pooling | `postgresql://postgres:postgres@localhost:5432/ticket_booking?schema=public` |
| `REDIS_URL` | Redis instance connection URI | `redis://localhost:6379` |
| `JWT_ACCESS_SECRET` | Secret key for signing short-lived access tokens (15m) | `your-secure-access-secret-32-chars-min` |
| `JWT_REFRESH_SECRET` | Secret key for signing long-lived refresh tokens (7d) | `your-secure-refresh-secret-32-chars-min` |
| `TICKET_SIGNING_SECRET` | HMAC-SHA256 key for signing digital ticket QR tokens | `your-hmac-ticket-signing-secret` |
| `CLIENT_URL` | Frontend origin for CORS and WebSocket handshake whitelist | `http://localhost:5173` |

---

## 📊 Database Schema (Entity-Relationship Diagram)

```mermaid
erDiagram
    User ||--o{ Booking : "places"
    User ||--o{ Waitlist : "joins"
    User ||--o{ WaitlistOffer : "receives"
    User ||--o{ OrganiserApplication : "submits"
    User ||--o{ Event : "creates (organiser)"

    Venue ||--o{ SeatLayout : "has"
    Venue ||--o{ Show : "hosts"
    
    SeatLayout ||--o{ Seat : "defines"
    SeatLayout ||--o{ Show : "instantiates"

    Event ||--o{ Show : "schedules"

    Show ||--o{ ShowCategoryPricing : "configures"
    Show ||--o{ ShowSeatStatus : "tracks live state"
    Show ||--o{ Booking : "has"
    Show ||--o{ Waitlist : "queues"
    Show ||--o{ WaitlistOffer : "offers"

    Booking ||--o{ BookingSeat : "reserves"
    Booking ||--o{ Payment : "has"

    Seat ||--o{ BookingSeat : "referenced in"
    Seat ||--o{ ShowSeatStatus : "status per show"

    User {
        string id PK
        string email UK
        string passwordHash
        string name
        enum role "CUSTOMER | ORGANISER | ADMIN"
    }

    Venue {
        string id PK
        string name
        string address
        string city
        int capacity
    }

    SeatLayout {
        string id PK
        string venueId FK
        string name
        int totalRows
        int totalCols
    }

    Seat {
        string id PK
        string layoutId FK
        string rowLabel
        int seatNumber
        enum category "PREMIUM | STANDARD | ECONOMY"
        int coordX
        int coordY
        boolean isAccessible
    }

    Event {
        string id PK
        string organiserId FK
        string title
        string description
        string posterUrl
        enum type "MOVIE | CONCERT"
        int durationMin
    }

    Show {
        string id PK
        string eventId FK
        string venueId FK
        string layoutId FK
        datetime startTime
        datetime endTime
        int holdDurationSeconds
    }

    ShowCategoryPricing {
        string id PK
        string showId FK
        enum category "PREMIUM | STANDARD | ECONOMY"
        float price
    }

    ShowSeatStatus {
        string id PK
        string showId FK
        string seatId FK
        enum status "AVAILABLE | HELD | BOOKED"
        string heldByUserId
        datetime heldExpiresAt
    }

    Booking {
        string id PK
        string showId FK
        string userId FK
        enum status "CONFIRMED | CANCELLED"
        float totalPrice
        datetime checkedInAt
    }

    BookingSeat {
        string id PK
        string bookingId FK
        string showId FK
        string seatId FK
        float pricePaid
    }

    Payment {
        string id PK
        string bookingId FK
        float amount
        enum status "SUCCESS | REFUNDED"
    }

    Waitlist {
        string id PK
        string showId FK
        string userId FK
        enum category "PREMIUM | STANDARD | ECONOMY"
        int requestedSeats
        datetime joinedAt
        enum status "WAITING | OFFERED | EXPIRED | FULFILLED | LEFT"
    }

    WaitlistOffer {
        string id PK
        string waitlistId FK
        string showId FK
        string userId FK
        string seatIds
        datetime expiresAt
        enum status "PENDING | CLAIMED | EXPIRED"
    }
```

---

## ⚙️ Seat-Hold & Waitlist Engine Explained

### 1. Temporary Seat Holds (Redis + DB Sync)
1. **Selecting a Seat**: When a user clicks an available seat, the backend attempts to acquire an atomic distributed lock via Redis (`SET lock:seat:<showId>:<seatId> <userId> NX EX <ttl>`).
2. **Hold Verification**: If the lock succeeds and the seat is not already confirmed in PostgreSQL, a temporary hold key (`hold:seat:<showId>:<seatId>`) is created with the show's configured TTL (default 10 minutes).
3. **Real-Time Broadcast**: The server updates the seat status in Redis, syncs `ShowSeatStatus` in Postgres, and broadcasts a `seat:held` WebSocket event to all clients viewing that show room.
4. **Client-Side Countdown**: The user sees a live countdown timer. Other users see the seat marked as held in real time.
5. **Hold Expiry or Abandonment**:
   - If the user navigates away or closes the tab, an explicit `navigator.sendBeacon` call releases the hold immediately.
   - If the countdown runs out, the background sweeper detects expired holds, deletes the Redis keys, resets the seat status to `AVAILABLE`, and emits `seat:released`.

### 2. Waitlist Auto-Assignment & Offer Progression
1. **Joining the Queue**: When a seat category is sold out, users join a FIFO waitlist stored in a Redis Sorted Set (`waitlist:<showId>:<category>`), scored by entry timestamp. Users can specify group size constraints (e.g., "Only notify if 2+ contiguous seats become available").
2. **Freed Seat Detection**: When a booking is cancelled or held seats expire in that category, the waitlist engine pops the earliest eligible user from the sorted set.
3. **Dedicated Lock & Offer Creation**: The engine places an exclusive hold on the freed seats for that specific user and generates a 15-minute `WaitlistOffer`.
4. **Notification**: The customer receives an instant WebSocket alert (`waitlist:offered`) and email notification with a direct claim link.
5. **Chain Progression**: If the customer does not claim the offer within 15 minutes, the sweeper expires the offer, releases the hold, and recursively advances to the next customer in the queue.
