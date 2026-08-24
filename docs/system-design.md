# System Design: High-Concurrency Reservation & Real-Time Waitlist Engine

## 1. Two-Layer Locking Strategy & Race Condition Prevention

High-concurrency ticketing engines face extreme write contention during burst-demand drops. If two customers attempt to reserve the same seat simultaneously, uncoordinated database transactions cause deadlocks or double-booking anomalies. TicketVault enforces a two-layer concurrency architecture:

```
[Customer Action] 
       │
       ▼
[Layer 1: In-Memory Distributed Lock] ──> Redis SETNX (10s lock TTL, 10m hold)
       │
       ▼
[Layer 2: ACID Relational Confirmation] ──> PostgreSQL SELECT ... FOR UPDATE
                                           + Unique Index on (showId, seatId) WHERE NOT CANCELLED
```

### Layer 1: Fast Distributed Hold via Redis
When a customer clicks a seat, the application issues an atomic `SET lock:seat:{showId}:{seatId} {userId} NX EX 10` in Redis. If another customer acquired the lock milliseconds earlier, `SETNX` returns nil immediately, short-circuiting database traffic. Upon winning the lock, the server sets `hold:seat:{showId}:{seatId}` with the show's configured hold TTL (default 600s), writes user metadata, and updates `ShowSeatStatus` asynchronously.

### Layer 2: ACID Relational Confirmation via PostgreSQL
When the customer submits checkout, the application executes a PostgreSQL transaction:
1. Locks the record via `SELECT * FROM "ShowSeatStatus" WHERE "showId" = $1 AND "seatId" = $2 FOR UPDATE`.
2. Verifies the seat is marked `HELD` and belongs to the requesting `userId`.
3. Inserts `Booking` and `BookingSeat` records.
4. Transitions `ShowSeatStatus` to `BOOKED`.
5. Releases the Redis hold and distributed lock.

**Exact Race Condition Prevented**: A split-brain race condition where a user's Redis hold expires *during* checkout execution while a second user acquires the lock and initiates checkout concurrently. PostgreSQL row-level locking forces one transaction to evaluate first, and the partial unique index `UNIQUE ("showId", "seatId") WHERE status != 'CANCELLED'` ensures the database physically rejects duplicate bookings.

---

## 2. TTL Expiry Mechanism: Active Polling Sweeper vs Keyspace Notifications

To expire abandoned holds, the system implements an **active background sweeper** instead of relying on Redis keyspace notifications (`__keyevent@0__:expired`).

### Why Keyspace Notifications Were Rejected
Redis keyspace notifications operate over a fire-and-forget pub/sub model with zero delivery guarantees. If an API instance restarts, experiences a network blip, or drops a socket packet during deployment, the expiration event is lost permanently, leaving seats permanently locked. Furthermore, Redis evicts keys lazily (on access) or via randomized background sampling, causing expiration notifications to lag by minutes under memory pressure.

### Sweeper Architecture
The background sweeper executes every 3,000ms:
1. Scans active `hold:seat:*` records in Redis.
2. Identifies keys where `expiresAt <= Date.now()`.
3. Deletes expired Redis hold keys, updates `ShowSeatStatus` to `AVAILABLE` in PostgreSQL, and broadcasts a `seat:released` event.
4. Invokes the waitlist engine to check for waiting customers in that category.

This active polling guarantees deterministic, auditable seat recovery even across server restarts or Redis failovers.

---

## 3. FIFO Waitlist Auto-Assignment & Recursive Offer Chain

When a seat category sells out, customers join a FIFO queue backed by a Redis Sorted Set (`waitlist:{showId}:{category}`). The member is `userId` and the score is the integer timestamp of joining (`Date.now()`).

```
[Freed Seat (Cancellation or Expired Hold)]
                   │
                   ▼
     [Pop Earliest FIFO Waiter] ──> Redis ZPOPMIN
                   │
                   ▼
     [Acquire Dedicated Hold] ────> Redis Hold Key (Locked to Waiter)
                   │
                   ▼
     [Create 15-Min Offer Record] ──> Status: PENDING
                   │
         ┌─────────┴─────────┐
         ▼                   ▼
   [User Claims]      [User Ignores / 15m Expiry]
         │                   │
  [Create Booking]    [Expire Offer -> Pop Next FIFO Waiter]
```

When a booking is cancelled or a hold expires:
1. The waitlist service runs `ZPOPMIN` on the target show and category.
2. If group preferences exist (e.g., party of 2), it inspects the queue to match contiguous available seats.
3. An exclusive hold is placed on the seats for that customer, and a `WaitlistOffer` row is created with a 15-minute expiration timestamp.
4. The user receives an instant WebSocket push (`waitlist:offered`) and notification.
5. If the offer expires without claim, the waitlist sweeper marks it `EXPIRED`, releases the hold, and recursively advances to the next customer in the queue.

---

## 4. Real-Time Seat Map Propagation

Live seat state is propagated using Socket.io over dedicated show rooms (`show:{showId}`).

```
[Seat Mutation] ──> [API Controller] ──> [Socket.io Room: show:{showId}]
                                                │
                            ┌───────────────────┼───────────────────┐
                            ▼                   ▼                   ▼
                     [Customer A]        [Customer B]        [Customer C]
```

1. **Room Scoping**: Clients join `show:{showId}` upon viewing a seat map and leave on unmount.
2. **Atomic Broadcasts**: Whenever a hold is placed (`seat:held`), released (`seat:released`), or booked (`seat:booked`), the server emits the updated seat ID, user ID, status, and expiration timestamp.
3. **Reconnect-Safe Reconciliation**: On connection drops, the Socket.io client catches the `connect` event and immediately re-fetches `/api/shows/{showId}/seatmap` to re-sync hold timers and map states without UI desynchronization.
