# TicketVault - High-Concurrency Ticket Booking Platform

[![Vercel Deployment](https://img.shields.io/badge/Frontend-Vercel-black?style=for-the-badge&logo=vercel)](https://ticket-vault-web-swart.vercel.app)
[![Render API](https://img.shields.io/badge/Backend%20API-Render-46E3B7?style=for-the-badge&logo=render)](https://ticket-vault-api.onrender.com)
[![Neon Database](https://img.shields.io/badge/Database-Neon%20Postgres-00E599?style=for-the-badge&logo=postgresql)](https://neon.tech)
[![Upstash Redis](https://img.shields.io/badge/Cache-Upstash%20Redis-00E599?style=for-the-badge&logo=redis)](https://upstash.com)

A production-grade, high-throughput entertainment seat reservation platform featuring real-time distributed seat holds, two-tier concurrency control, FIFO waitlists with automated seat re-assignment, cryptographic QR pass generation, visual venue builder, and retrospective past event archives.

---

## 🌐 Live Production Deployments

- 🖥️ **Live Web Application (Frontend)**: [https://ticket-vault-web-swart.vercel.app](https://ticket-vault-web-swart.vercel.app)
- ⚙️ **Live Backend API (Render)**: [https://ticket-vault-api.onrender.com](https://ticket-vault-api.onrender.com)
- 🩺 **API Health Check**: [https://ticket-vault-api.onrender.com/api/health](https://ticket-vault-api.onrender.com/api/health)

---

## 🔑 Demo Login Accounts

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@ticketvault.com` | `Customer@123456` | Book live tickets, join FIFO waitlists, view bookings & retrospective archives |
| **Organiser** | `organiser@ticketvault.com` | `Organiser@123456` | Create events, schedule shows, set tier pricing, real-time analytics |
| **Platform Admin** | `admin@ticketvault.com` | `Admin@123456` | Visual venue builder, layout preset designer, organiser review, scanner check-ins |

---

## 🏗️ Architecture & Cloud Infrastructure

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Custom Cinematic Dark/Red Theme *(Deployed on **Vercel**)*
- **Backend API**: Node.js, Express, TypeScript, Prisma ORM, Socket.IO WebSockets *(Deployed on **Render**)*
- **Database**: Serverless PostgreSQL 16 with connection pooling *(Hosted on **Neon Cloud**)*
- **Cache & Distributed Locks**: Cloud Redis with TLS *(Hosted on **Upstash**)*
- **Monorepo**: npm workspaces (`@ticket-booking/shared`, `@ticket-booking/api`, `@ticket-booking/web`)

---

## ⚙️ Core Engineering Highlights

### 1. Two-Tier Distributed Seat-Hold Engine
- **Atomic Acquisition**: When a customer clicks a seat, an atomic distributed lock is acquired in Upstash Redis (`SET lock:seat:<showId>:<seatId> <userId> NX EX <ttl>`).
- **Synchronized Broadcast**: The seat status is cached in Redis, synced in Neon PostgreSQL, and broadcast to all connected theatergoers in the same show room via WebSockets in `<15ms`.
- **Automated Expiry & Sweepers**: Background sweepers continuously detect abandoned or expired holds, releasing locks and emitting real-time canvas updates.

### 2. FIFO Waitlist Auto-Assignment
- When prime seating categories sell out, customers can join a FIFO queue scored in a Redis Sorted Set.
- If a booking is cancelled or a hold expires, the engine locks the freed seats exclusively for the next eligible customer in line and delivers an instant WebSocket claim alert.

### 3. Interactive Cinema & Stadium Seat Maps
- Responsive 2D canvas with zoom, category tier filtering, wheelchair accessible filtering, and optimal group seating algorithms.

### 4. Concluded Past Events Retrospective
- Dedicated retrospective archive column and overview mode with verified attendee reviews, venue retrospective details, and production accolades.

---

## 🚀 Local Development Setup

### 1. Clone & Install
```bash
git clone https://github.com/Shlok2814/Ticket-Vault.git
cd Ticket-Vault
npm install
```

### 2. Configure Environment Variables
Create `.env` inside `apps/api/.env`:
```env
PORT=4000
NODE_ENV=development
DATABASE_URL="your-neon-or-local-postgres-url"
DIRECT_URL="your-neon-direct-postgres-url"
REDIS_URL="your-upstash-or-local-redis-url"
CORS_ORIGIN=http://localhost:5173
JWT_ACCESS_SECRET=your_jwt_access_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

### 3. Run Dev Server
```bash
# Start backend and frontend concurrently
npm run dev:api
npm run dev:web
```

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
```
