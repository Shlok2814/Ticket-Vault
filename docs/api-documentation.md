# TicketVault API Documentation

All API responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

Error responses follow:
```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Human readable error message",
    "code": "ERROR_CODE",
    "details": []
  }
}
```

---

## 1. Authentication & User Management

### `POST /api/auth/register`
- **Access**: Public (Rate-limited)
- **Description**: Registers a new customer account.
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123!",
    "name": "Jane Doe"
  }
  ```
- **Response** `(201 Created)`: Returns `user` object and sets `refreshToken` HTTP-only cookie. Returns `{ user, accessToken }`.

### `POST /api/auth/login`
- **Access**: Public (Rate-limited)
- **Description**: Authenticates user via Argon2 password verification.
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Response** `(200 OK)`: Returns `{ user, accessToken }` and sets `refreshToken` cookie.

### `POST /api/auth/refresh`
- **Access**: Public
- **Description**: Rotates refresh token and issues a new access token.
- **Response** `(200 OK)`: Returns `{ accessToken }`.

### `POST /api/auth/logout`
- **Access**: Authenticated
- **Description**: Clears refresh token cookie and invalidates session.

### `GET /api/auth/me`
- **Access**: Authenticated (Bearer Token)
- **Description**: Returns current authenticated user profile and role.

---

## 2. Organiser Verification & Admin Approvals

### `POST /api/organiser/apply`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Submits an application for ORGANISER role.
- **Request Body**:
  ```json
  {
    "organisationName": "Apex Live Events LLC",
    "contactEmail": "contact@apexevents.com"
  }
  ```
- **Response** `(201 Created)`: Returns pending application.

### `GET /api/admin/applications`
- **Access**: Authenticated (ADMIN only)
- **Description**: Lists all pending and processed organiser verification applications.

### `POST /api/admin/applications/:id/approve`
- **Access**: Authenticated (ADMIN only)
- **Description**: Approves application and elevates user role to `ORGANISER`.

---

## 3. Venues & Visual Seat Layout Builder

### `GET /api/venues`
- **Access**: Public
- **Description**: Lists all venues with layouts.

### `POST /api/venues`
- **Access**: Authenticated (ADMIN)
- **Request Body**:
  ```json
  {
    "name": "Grand Hall",
    "address": "100 Theater Way",
    "city": "San Francisco",
    "capacity": 500
  }
  ```

### `POST /api/venues/:id/layouts`
- **Access**: Authenticated (ADMIN)
- **Description**: Saves visual canvas layout with seat coordinates, curved rows, and tiers.
- **Request Body**:
  ```json
  {
    "name": "Proscenium Layout A",
    "totalRows": 15,
    "totalCols": 24,
    "seats": [
      {
        "rowLabel": "A",
        "seatNumber": 1,
        "category": "PREMIUM",
        "coordX": 120,
        "coordY": 80,
        "isAccessible": false
      }
    ]
  }
  ```

### `POST /api/venues/:venueId/layouts/:layoutId/clone`
- **Access**: Authenticated (ADMIN)
- **Description**: Clones an existing layout to another venue.

---

## 4. Events, Shows & Pricing

### `GET /api/events`
- **Access**: Public
- **Description**: Lists all public events.

### `POST /api/events`
- **Access**: Authenticated (ORGANISER | ADMIN)
- **Request Body**:
  ```json
  {
    "title": "Interstellar Live Concert",
    "description": "Orchestral score performed live with film projection",
    "posterUrl": "https://images.unsplash.com/...",
    "type": "CONCERT",
    "durationMin": 150
  }
  ```

### `GET /api/shows`
- **Access**: Public
- **Description**: Lists upcoming active shows with category pricing breakdown.

### `POST /api/shows`
- **Access**: Authenticated (ORGANISER | ADMIN)
- **Request Body**:
  ```json
  {
    "eventId": "uuid",
    "venueId": "uuid",
    "layoutId": "uuid",
    "startTime": "2026-09-01T19:30:00Z",
    "endTime": "2026-09-01T22:00:00Z",
    "holdDurationSeconds": 600,
    "categoryPricings": [
      { "category": "PREMIUM", "price": 120.00 },
      { "category": "STANDARD", "price": 75.00 },
      { "category": "ECONOMY", "price": 45.00 }
    ]
  }
  ```

### `GET /api/shows/:id/analytics`
- **Access**: Authenticated (Show Organiser | ADMIN)
- **Description**: Returns tickets sold, revenue by category, hold abandonment rate, waitlist depth, and heuristic pricing advisory (`UNDERPRICED` / `OVERPRICED` / `OPTIMAL`).

---

## 5. Live Seat Map, Holds & Group Optimizer

### `GET /api/shows/:showId/seatmap`
- **Access**: Public / Optional Auth
- **Description**: Returns SVG seat coordinate map, category pricing, and real-time seat statuses (`AVAILABLE`, `HELD_BY_YOU`, `HELD_BY_OTHER`, `BOOKED`).

### `POST /api/shows/:showId/seats/:seatId/hold`
- **Access**: Authenticated (CUSTOMER)
- **Headers**: `x-poi-timestamp: <client-mount-timestamp>`
- **Description**: Acquires atomic Redis distributed lock, validates hold against PostgreSQL, sets TTL hold, and broadcasts `seat:held`.
- **Response** `(200 OK)`: `{ success: true, data: { seatId, status: "HELD_BY_YOU", expiresAt } }`.

### `POST /api/shows/:showId/seats/hold-batch`
- **Access**: Authenticated (CUSTOMER)
- **Headers**: `x-poi-timestamp: <client-mount-timestamp>`
- **Description**: Atomically acquires distributed locks and holds a group block of seats.
- **Request Body**:
  ```json
  {
    "seatIds": ["seat-1-id", "seat-2-id", "seat-3-id"]
  }
  ```

### `POST /api/shows/:showId/seats/:seatId/release`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Releases user hold and broadcasts `seat:released`.

---

## 6. Checkout, Bookings & Check-In Scanner

### `POST /api/bookings/checkout`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Executes PostgreSQL ACID transaction with row-level locking (`SELECT ... FOR UPDATE`), creates `Booking` and `BookingSeat` records, clears Redis holds, and generates HMAC signed QR pass.
- **Request Body**:
  ```json
  {
    "showId": "uuid",
    "seatIds": ["seat-1-id", "seat-2-id"]
  }
  ```
- **Response** `(201 Created)`: Returns `BookingDto` containing signed `qrCodeDataUrl`.

### `POST /api/bookings/:id/cancel`
- **Access**: Authenticated (Booking Owner | ADMIN)
- **Description**: Cancels booking, refunds payment, and **automatically triggers waitlist assignment** for freed categories.

### `GET /api/bookings/my-bookings`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Returns all confirmed and cancelled bookings for the user.

### `POST /api/bookings/check-in`
- **Access**: Authenticated (ORGANISER | ADMIN)
- **Description**: Scans and cryptographically verifies HMAC signed ticket QR pass for venue entry.
- **Request Body**:
  ```json
  {
    "ticketToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
  ```

---

## 7. Priority Waitlist Engine

### `POST /api/waitlist/join`
- **Access**: Authenticated (CUSTOMER)
- **Request Body**:
  ```json
  {
    "showId": "uuid",
    "category": "PREMIUM",
    "requestedSeats": 2
  }
  ```
- **Response** `(201 Created)`: Enqueues into Redis sorted set and returns `{ queuePosition, waitlistId }`.

### `GET /api/waitlist/my-entries`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Returns active waitlist entries, live FIFO positions, and active time-limited offers.

### `POST /api/waitlist/offers/:id/claim`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Claims a 15-minute waitlist offer and directly transitions to confirmed booking.

### `POST /api/waitlist/:id/leave`
- **Access**: Authenticated (CUSTOMER)
- **Description**: Removes user from Redis sorted set waitlist.
