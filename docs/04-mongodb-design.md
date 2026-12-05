# MongoDB Database Design — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 2.0 — SSLCommerz and fixed-fare update |
| Date | 28 November 2026 |
| Status | Authoritative design |
| Database | MongoDB Atlas M0 (free/shared tier) |
| Driver | Official `mongodb` Node.js driver |
| Auth storage | Better Auth MongoDB adapter |
| Currency | BDT only |
| Country context | Bangladesh |
| Time zone | `Asia/Dhaka` for display; UTC for storage |

---

## 1. Design principles

1. **MongoDB only.** No PostgreSQL, no SQLite, no second database.
2. **No multi-document transactions.** Atlas M0 does not support them. Safety comes from single-document atomic updates plus unique indexes.
3. **Trip-specific inventory.** A seat belongs to one scheduled trip, not to a train and not to a class.
4. **Fixed fare per train.** The train stores `fareBdt`; each generated trip and booking stores a snapshot so later fare edits do not rewrite history.
5. **Simple documents.** Beginner-readable fields, no deep nesting except small arrays.
6. **Server-owned truth.** Roles, prices, seat states, references, and payment results are written only by the backend.
7. **No cancellation or refund collections.** They are deliberately absent.
8. **No card data.** SSLCommerz hosts the payment form; the app stores gateway references only.

---

## 2. Atlas and Better Auth configuration decision

The Better Auth MongoDB adapter can run in two modes:

- With a `MongoClient` passed to the adapter: transactions are enabled.
- With only a database object: transactions are disabled.

**Decision:** On Atlas M0, pass only the database object. Do not pass `client` to the adapter. This matches the official MongoDB adapter guidance for standalone/non-transaction environments.

Consequences:

- Better Auth still creates its required collections and indexes.
- An earlier write may remain if a later write in the same auth request fails. For this educational MVP this is acceptable.
- If the project later moves to a paid Atlas replica set, the adapter can be switched to transaction mode without changing application collections.

---

## 3. Collection overview

| Collection | Owner | Purpose |
| --- | --- | --- |
| `user` | Better Auth | Registered users and their role. |
| `session` | Better Auth | Login sessions. |
| `account` | Better Auth | Credential accounts. |
| `verification` | Better Auth | Verification tokens. |
| `jwks` | Better Auth JWT plugin | Public keys used to verify JWTs. |
| `stations` | App | Fictional stations. |
| `routes` | App | Ordered station lists. |
| `trains` | App | Train identity, route reference, and fixed fare. |
| `schedules` | App | Weekday rules and planned times in BD time. |
| `trips` | App | Dated, bookable journeys with a fare snapshot. |
| `tripSeats` | App | Exactly 100 seats per trip. |
| `holds` | App | Temporary 10-minute reservations. |
| `bookings` | App | Pending or confirmed bookings. |
| `payments` | App | SSLCommerz session and payment state. |
| `paymentNotifications` | App | Validated IPN notifications for idempotency. |

Better Auth owns its five collections. The app must not manually rewrite them except through Better Auth APIs.

---

## 4. Collection details

### 4.1 `user` — Better Auth managed

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Better Auth user ID. |
| `name` | string | Account holder display name. |
| `email` | string | Unique login email. |
| `role` | string | Managed by Better Auth admin plugin: `passenger`, `operator`, or `admin`. |
| `createdAt` | Date | Better Auth timestamp. |

Rules:

- Default role is `passenger`.
- Signup input containing `role` is ignored.
- Only Better Auth admin endpoints may change `role`.
- No password hash field is read or written by custom code.

### 4.2 `session`, `account`, `verification`, `jwks` — Better Auth managed

These collections are created and indexed by the adapter/plugins. The custom API only reads identity through `auth.api.getSession()` or verifies JWTs against `/api/auth/jwks`.

### 4.3 `stations`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `code` | string | Unique uppercase short code. |
| `name` | string | Fictional station name. |
| `city` | string | Fictional or real-inspired city label. |
| `createdAt` | Date | Server timestamp. |

Index: `{ code: 1 }` unique.

### 4.4 `routes`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `name` | string | Human-readable route name. |
| `stops` | array | Ordered `{ stationId, order }` objects. |
| `createdBy` | string | Admin user ID. |
| `createdAt` | Date | Server timestamp. |

Rules:

- At least two distinct stations.
- `order` starts at 1 and has no gaps.
- Public search uses `order` to confirm origin comes before destination.

Index: `{ name: 1 }` unique.

### 4.5 `trains`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `number` | string | Unique fictional train number. |
| `name` | string | Fictional train name. |
| `routeId` | ObjectId | Reference to `routes._id`. |
| `fareBdt` | number | **Fixed fare in whole BDT** for this train. |
| `description` | string | Optional short note. |
| `createdAt` | Date | Server timestamp. |
| `updatedAt` | Date | Last edit timestamp. |

Rules:

- Operator or Admin may edit `fareBdt`.
- Editing `fareBdt` affects only trips generated afterwards.
- No fare field exists on routes, schedules, seats, or passenger types.

Indexes:

- `{ number: 1 }` unique.
- `{ routeId: 1 }`.

### 4.6 `schedules`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `trainId` | ObjectId | Reference to `trains._id`. |
| `daysOfWeek` | array | Numbers 0–6, where 0 is Sunday. |
| `departureTime` | string | `HH:mm` in Asia/Dhaka. |
| `arrivalTime` | string | `HH:mm` in Asia/Dhaka. |
| `arrivalDayOffset` | number | 0 or 1 for next-day arrival. |
| `active` | boolean | Whether trips may be generated. |

Index: `{ trainId: 1, active: 1 }`.

### 4.7 `trips`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `trainId` | ObjectId | Reference to `trains._id`. |
| `routeId` | ObjectId | Copied from train for simpler public search. |
| `journeyDate` | string | `YYYY-MM-DD` in Asia/Dhaka. |
| `departureAt` | Date | Absolute UTC date-time. |
| `arrivalAt` | Date | Absolute UTC date-time including `+1 day` if needed. |
| `fareBdt` | number | Snapshot of `trains.fareBdt` at generation time. |
| `status` | string | `scheduled` or `inactive`. `inactive` only hides a trip from new sales. |
| `createdAt` | Date | Server timestamp. |

Rules:

- A trip is the bookable entity.
- Train edits do not rewrite old trip facts except optional display-name joins.
- No classes, segment fares, or date-based pricing exist.

Indexes:

- `{ trainId: 1, journeyDate: 1 }`.
- `{ journeyDate: 1, status: 1 }`.
- `{ routeId: 1, journeyDate: 1 }`.

### 4.8 `tripSeats`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `tripId` | ObjectId | Reference to `trips._id`. |
| `seatNumber` | number | 1–100. |
| `status` | string | `available`, `held`, or `booked`. |
| `holdId` | ObjectId or null | Current hold, only when `held`. |
| `bookingId` | ObjectId or null | Confirming booking, only when `booked`. |
| `holdExpiresAt` | Date or null | Copied from hold for fast cleanup. |
| `updatedAt` | Date | Last state change. |

Rules:

- Generation creates exactly 100 documents per trip.
- The only safe hold transition: match `{ tripId, seatNumber, status: "available" }`, then set `held`, `holdId`, `holdExpiresAt`.
- Release matches `{ tripId, seatNumber, status: "held", holdId }`, then sets `available`.
- Confirm matches `{ tripId, seatNumber, status: "held", holdId }`, then sets `booked`.
- No other status is accepted.
- Capacity is not editable.

Indexes:

- `{ tripId: 1, seatNumber: 1 }` unique.
- `{ tripId: 1, status: 1 }`.
- `{ holdId: 1 }` sparse.
- `{ holdExpiresAt: 1, status: 1 }` sparse.

### 4.9 `holds`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key, used as `holdId`. |
| `userId` | string | Better Auth user ID of the buyer. |
| `tripId` | ObjectId | Reference to `trips._id`. |
| `seatNumbers` | array | Selected seat numbers, e.g. `[12, 13]`. |
| `bookingId` | ObjectId | Linked pending booking. |
| `status` | string | `active`, `confirmed`, `expired`, `released`. |
| `expiresAt` | Date | Ten minutes after `createdAt`. |
| `createdAt` | Date | Server timestamp. |

Indexes:

- `{ expiresAt: 1, status: 1 }` — lazy cleanup query.
- `{ userId: 1, status: 1 }`.
- `{ tripId: 1, status: 1 }`.

### 4.10 `bookings`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `userId` | string | Buyer/account owner from Better Auth session. |
| `tripId` | ObjectId | Booked trip. |
| `holdId` | ObjectId | Source hold. |
| ookingReference | string or null | Unique uppercase reference; null until confirmed. |
| contactEmail | string | Booking contact / confirmation email target. |
| contactPhone | string | Booking contact number. |
| passengers | array | One passenger per selected seat: { seatNumber, name, age, gender, idType, idLast4 }. |
| `boardingStationId` | ObjectId | Origin from search. |
| `destinationStationId` | ObjectId | Destination from search. |
| `seatNumbers` | array | Selected seats. |
| `fareBdt` | number | Snapshot of `trips.fareBdt` at hold time. |
| `totalPaidBdt` | number or null | Validated BDT amount paid; null until success. |
| `bookingStatus` | string | `pending_payment`, `confirmed`, `failed`, `cancelled`, `expired`. |
| `paymentStatus` | string | `pending`, `succeeded`, `failed`, `cancelled`, `expired`, `succeeded_unfulfilled`. |
| `emailStatus` | string | `not_sent`, `sent`, `failed`. |
| `exceptionFlag` | boolean | True for validated success after hold expiry. |
| `checkedOutAt` | Date or null | When SSLCommerz session was created. |
| `confirmedAt` | Date or null | Set by validated IPN processing. |
| `createdAt` | Date | Server timestamp. |

Rules:

- One booking has one passenger per selected seat; passengers[].seatNumber matches seatNumbers.
- Buyer and passengers may be different people.
- Passenger history filters by userId.
- Operator/Admin views are read-only.
- No cancellation or amendment fields exist.

Indexes:

- `{ userId: 1, createdAt: -1 }`.
- `{ bookingReference: 1 }` unique sparse.
- `{ tripId: 1, createdAt: -1 }`.
- `{ holdId: 1 }` unique.
- `{ exceptionFlag: 1 }` sparse.

### 4.11 `payments`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `bookingId` | ObjectId | Unique reference to booking. |
| `provider` | string | Always `sslcommerz`. |
| `environment` | string | Always `sandbox` in MVP. |
| `tranId` | string | Our unique gateway transaction ID sent as SSLCommerz `tran_id`. |
| `sessionKey` | string or null | SSLCommerz `sessionkey` from initiation. |
| `validationId` | string or null | SSLCommerz `val_id` from validated notification. |
| `bankTranId` | string or null | SSLCommerz bank transaction ID for logs. |
| `amountBdt` | number | Must equal booking fare; sent to gateway as `xxx.00`. |
| `currency` | string | Always `BDT`. |
| `status` | string | `pending`, `succeeded`, `failed`, `cancelled`, `expired`, `succeeded_unfulfilled`. |
| `createdAt` | Date | Server timestamp. |
| `updatedAt` | Date | Server timestamp. |

Indexes:

- `{ bookingId: 1 }` unique.
- `{ tranId: 1 }` unique.
- `{ validationId: 1 }` unique sparse.

### 4.12 `paymentNotifications`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key. |
| `validationId` | string | SSLCommerz `val_id`, unique. |
| `tranId` | string | Matched SSLCommerz `tran_id`. |
| `rawStatus` | string | `VALID`, `VALIDATED`, `FAILED`, `CANCELLED`, `UNATTEMPTED`, or `EXPIRED`. |
| `status` | string | `processed` or `ignored_late_success`. |
| `amountBdt` | number | Validated amount for audit. |
| `receivedAt` | Date | Server timestamp. |

Rules:

- Insert only after Order Validation API confirms `VALID` or `VALIDATED` and amount/tran_id/currency match.
- A duplicate `validationId` means the notification was already handled; return `200` without repeating work.
- This collection is an idempotency log, not a queue.

Index: `{ validationId: 1 }` unique.

---

## 5. Concurrency strategy

### 5.1 Why no transactions

Atlas M0 is the agreed tier. Multi-document ACID transactions are not used here. Each seat is its own document, so a single conditional update is atomic without a transaction.

### 5.2 Hold algorithm

1. Read requested seat numbers from the request body only.
2. Run lazy cleanup first.
3. Sort seat numbers ascending.
4. For each seat, attempt an atomic conditional update from `available` to `held` with a new `holdId`.
5. If all updates succeed, insert `holds` and pending `bookings`.
6. If any update fails, release only seats carrying this new `holdId`.
7. Return either a booking summary or `SEAT_TAKEN` / `PARTIAL_SEATS`.

“Rollback” means this compensating release by `holdId`; it does **not** mean a MongoDB transaction or driver session.

### 5.3 Lazy expiry algorithm

Called at the start of availability, hold creation, checkout creation, and IPN processing:

1. Find holds with `status: active` and `expiresAt <= now`.
2. Mark hold `expired` only if still `active`.
3. Release `tripSeats` where `status: held` and `holdId` matches.
4. Mark linked booking `expired` if still `pending_payment`.
5. Repeat calls are harmless.

### 5.4 IPN validation and confirmation algorithm

1. Receive SSLCommerz `POST` at `/api/payments/ipn`.
2. Require `tran_id` and `val_id`; otherwise return `400`.
3. If `validationId` already exists in `paymentNotifications`, return `200` immediately.
4. Call Order Validation API at the sandbox endpoint with `val_id`, store id, store password, and `format=json`.
5. Accept only validation `status` of `VALID` or `VALIDATED`.
6. Verify validated `tran_id`, `amount`, and `currency: "BDT"` match the booking.
7. Run lazy expiry first.
8. If hold is active, conditionally change seats to `booked`, generate the booking reference, set booking `confirmed` / payment `succeeded`, and store `totalPaidBdt`.
9. Send email only while `emailStatus === "not_sent"`; update `sent` or `failed` with a conditional write. No queue is introduced.
10. Insert `paymentNotifications`; a duplicate-key result means another delivery recorded it and no further side effects are needed.
11. If hold was already expired, set payment `succeeded_unfulfilled`, set `exceptionFlag`, record the notification as `ignored_late_success`, do not confirm, and send no email.
12. Return `200`.

### 5.5 Failure and cancel algorithm

1. Receive IPN with raw status `FAILED`, `CANCELLED`, `UNATTEMPTED`, or `EXPIRED`, or receive a fail/cancel return.
2. For return URLs, fetch authoritative status from backend; never confirm from the URL.
3. On validated IPN failure status, release seats scoped by `holdId`.
4. Mark booking `failed`, `cancelled`, or `expired` and payment with the same status.
5. Send no email.

---

## 6. Index creation and validation

Better Auth creates indexes for its own collections automatically. The app creates the indexes in this document during startup or a one-time seed/admin script.

Validation checks after seeding:

- `tripSeats` count for a trip is 100.
- Seat numbers are unique within a trip.
- Duplicate station code insert fails.
- Duplicate train number insert fails.
- Two concurrent holds for one seat produce one success.
- Duplicate `val_id` insert fails.

---

## 7. Seed dataset

All data is fictional.

| Entity | Seed |
| --- | --- |
| Users | 1 Passenger, 1 Operator, 1 Admin (Admin created via Better Auth admin process). |
| Stations | 20 fictional stations inspired by Bangladesh geography. |
| Routes | 5 ordered routes. |
| Trains | 10 fictional trains, each with a fixed integer BDT fare. |
| Schedules | Daily and selected-weekday patterns in BD time. |
| Trips | 30 dated trips across the next two weeks. |
| Seats | 100 per trip, all `available`. |
| Fares | Fixed per train, e.g. 450, 620, 780 BDT; copied to trips. |

No real fares, times, or identity data are copied from official sources.

---

## 8. Data lifecycle

| Event | Database effect |
| --- | --- |
| Registration | Better Auth creates `user`, `account`, optionally `verification`. |
| Role change | Better Auth admin plugin updates `user.role`. |
| Train fare edit | Updates `trains.fareBdt`; existing trips unchanged. |
| Trip generation | Insert `trips` with fare snapshot and 100 `tripSeats`. |
| Hold | Conditional seat updates; insert `holds` and pending `bookings`. |
| Checkout start | Insert/update `payments` with SSLCommerz `tranId` and `sessionKey`. |
| Validated success | Seats `booked`; booking `confirmed`; reference and `totalPaidBdt` set; payment `succeeded`; email handling; notification recorded. |
| Duplicate notification | Existing `paymentNotifications` record; no further writes. |
| Failure/decline | Seats released; booking `failed`; payment `failed`. |
| Cancel return/IPN | Seats released; booking `cancelled`; payment `cancelled`. |
| Expiry | Seats released; booking `expired`. |
| Late validated success | Payment `succeeded_unfulfilled`; booking unchanged; exception flag set; event recorded as ignored. |
| Email result | `bookings.emailStatus` updated. |

No event creates a cancellation or refund record.
