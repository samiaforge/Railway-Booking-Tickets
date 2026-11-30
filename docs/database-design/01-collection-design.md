# Database Design 01 — Collection Design

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Approved database design |
| Source | Approved Stage 05 database design review |
| Scope | Documentation only. No schemas, models, seed scripts, or application code. |
| Database | MongoDB Atlas M0, one database |
| Payment | SSLCommerz sandbox only |
| Currency | Integer BDT internally; `xxx.00` string at gateway boundary |
| Time | UTC storage; `Asia/Dhaka` display |

---

## 1. Design rules

1. **MongoDB only.** No second database.
2. **No multi-document transactions.** Atlas M0 is the agreed tier.
3. **Better Auth owns five collections.** Custom code must not hand-write them.
4. **Exactly 100 seats per trip.** Capacity is fixed and not editable.
5. **No seat classes.** No class, quota, RAC, or waitlist fields exist.
6. **Fixed fare per train.** `fareBdt` is the per-seat fare snapshot; `totalFareBdt` is the booking total.
7. **No TTL index.** Hold expiry is application-controlled through `expiresAt`.
8. **No card data.** SSLCommerz hosts the payment form.
9. **No cancellation or refund collections.** Late validated success is recorded as an exception only.
10. **Backend is the only source of truth for payment success.** Browser redirects never confirm bookings.

---

## 2. Collection list

| Collection | Owner | Purpose |
| --- | --- | --- |
| `user` | Better Auth | Registered accounts and role |
| `session` | Better Auth | Login sessions |
| `account` | Better Auth | Credential accounts |
| `verification` | Better Auth | Verification tokens |
| `jwks` | Better Auth JWT plugin | Public keys for JWT verification |
| `stations` | App | Fictional stations |
| `routes` | App | Ordered station lists |
| `trains` | App | Train identity and fixed per-seat fare |
| `schedules` | App | Weekday rules and planned times |
| `trips` | App | Dated bookable journeys with fare snapshot |
| `tripSeats` | App | Exactly 100 seats per trip |
| `holds` | App | Temporary 10-minute reservations and confirmation protection |
| `bookings` | App | Pending, confirming, or confirmed bookings |
| `payments` | App | SSLCommerz payment state |
| `paymentNotifications` | App | Validated IPN claims and idempotency log |

---

## 3. Better Auth-owned collections

### 3.1 `user`

Purpose: registered accounts and role. The app reads identity and role through Better Auth APIs only.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Better Auth user ID. App references use its string form. |
| `name` | String | Yes | Display name. |
| `email` | String | Yes | Unique login email. |
| `role` | String | Yes | `passenger`, `operator`, or `admin`; managed by Better Auth admin plugin. |
| `createdAt` | Date | Yes | Better Auth timestamp. |
| `updatedAt` | Date | Yes | Better Auth timestamp. |

Example, illustrative subset:

```text
{
  _id: ObjectId("671a00000000000000000001"),
  name: "Demo Passenger",
  email: "passenger@example.test",
  role: "passenger",
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- Public registration always creates `role: "passenger"`.
- Only Better Auth admin endpoints may change `role`.
- No custom password hash field is read or written by app code.

### 3.2 `session`

Purpose: login sessions. Created and indexed by Better Auth.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Session ID. |
| `userId` | String | Yes | Better Auth user ID. |
| `token` | String | Yes | Session token. |
| `expiresAt` | Date | Yes | Session expiry. |
| `createdAt` | Date | Yes | Created time. |
| `updatedAt` | Date | Yes | Updated time. |

Example:

```text
{
  _id: ObjectId("671a000000000000000000a1"),
  userId: "671a00000000000000000001",
  token: "session-token-value",
  expiresAt: ISODate("2026-12-06T08:00:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 3.3 `account`

Purpose: credential accounts. Managed by Better Auth.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Account ID. |
| `userId` | String | Yes | Better Auth user ID. |
| `providerId` | String | Yes | Usually `credential` in MVP. |
| `accountId` | String | Yes | Provider account identifier. |
| Password fields | String | As managed | Stored only by Better Auth; app never reads or writes them. |

Example, illustrative subset:

```text
{
  _id: ObjectId("671a000000000000000000a2"),
  userId: "671a00000000000000000001",
  providerId: "credential",
  accountId: "671a00000000000000000001"
}
```

### 3.4 `verification`

Purpose: verification tokens. Managed by Better Auth.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Verification ID. |
| `identifier` | String | Yes | Usually email. |
| `value` | String | Yes | Token value. |
| `expiresAt` | Date | Yes | Expiry. |
| `createdAt` | Date | Yes | Created time. |

Example:

```text
{
  _id: ObjectId("671a000000000000000000a3"),
  identifier: "passenger@example.test",
  value: "verification-token-value",
  expiresAt: ISODate("2026-11-29T09:00:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 3.5 `jwks`

Purpose: JWT public keys used by the API to verify Better Auth JWTs.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Key ID. |
| `publicKey` | String | Yes | Public key. |
| `privateKey` | String | Yes | Private key managed by Better Auth JWT plugin. |
| `createdAt` | Date | Yes | Created time. |

Example:

```text
{
  _id: ObjectId("671a000000000000000000a4"),
  publicKey: "public-key-value",
  privateKey: "private-key-value",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

---

## 4. App-owned catalogue collections

### 4.1 `stations`

Purpose: fictional stations used by routes, search, and bookings.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Station ID. |
| `code` | String | Yes | Unique uppercase code. |
| `name` | String | Yes | Fictional station name. |
| `city` | String | Yes | Fictional or real-inspired city label. |
| `createdAt` | Date | Yes | Server timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000010"),
  code: "DKA",
  name: "Dhaka Central (Fictional)",
  city: "Dhaka",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- `code` must be unique.
- All data is fictional and not affiliated with Bangladesh Railway.

### 4.2 `routes`

Purpose: ordered station lists that define a path.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Route ID. |
| `name` | String | Yes | Unique human-readable route name. |
| `stops` | Array | Yes | Ordered embedded objects `{ stationId, order }`. |
| `stops[].stationId` | ObjectId | Yes | Reference to `stations._id`. |
| `stops[].order` | Number | Yes | Starts at 1 and has no gaps. |
| `createdBy` | String | Yes | Admin user ID. |
| `createdAt` | Date | Yes | Server timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000020"),
  name: "Dhaka–Chittagong Demo Line",
  stops: [
    { stationId: ObjectId("671a00000000000000000010"), order: 1 },
    { stationId: ObjectId("671a00000000000000000011"), order: 2 }
  ],
  createdBy: "671a00000000000000000003",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- At least two distinct stations.
- `order` is sequential from 1.
- Search uses `order` to confirm origin comes before destination.

### 4.3 `trains`

Purpose: train identity and fixed per-seat fare.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Train ID. |
| `number` | String | Yes | Unique fictional train number. |
| `name` | String | Yes | Fictional train name. |
| `routeId` | ObjectId | Yes | Reference to `routes._id`. |
| `fareBdt` | Number | Yes | Positive integer BDT per seat. |
| `description` | String | No | Short note. |
| `createdAt` | Date | Yes | Server timestamp. |
| `updatedAt` | Date | Yes | Last edit timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000030"),
  number: "701",
  name: "Suborno Demo Express",
  routeId: ObjectId("671a00000000000000000020"),
  fareBdt: 620,
  description: "Fictional demo train",
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- Fare is fixed per train and never varies by route, distance, date, or passenger type.
- Editing `fareBdt` affects only trips generated afterwards.

### 4.4 `schedules`

Purpose: recurring weekday rules used to generate dated trips.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Schedule ID. |
| `trainId` | ObjectId | Yes | Reference to `trains._id`. |
| `daysOfWeek` | Array of Number | Yes | Values 0–6; 0 is Sunday. |
| `departureTime` | String | Yes | `HH:mm` in Asia/Dhaka. |
| `arrivalTime` | String | Yes | `HH:mm` in Asia/Dhaka. |
| `arrivalDayOffset` | Number | Yes | 0 or 1. |
| `active` | Boolean | Yes | Whether trips may be generated. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000040"),
  trainId: ObjectId("671a00000000000000000030"),
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  departureTime: "16:30",
  arrivalTime: "21:10",
  arrivalDayOffset: 0,
  active: true
}
```

Validation rules:

- Weekday numbers must be 0–6.
- `arrivalDayOffset` must be 0 or 1.
- Times are display times in Asia/Dhaka; stored trips use UTC Date values.

### 4.5 `trips`

Purpose: dated, bookable journeys. A trip owns the seat inventory.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Trip ID. |
| `trainId` | ObjectId | Yes | Reference to `trains._id`. |
| `routeId` | ObjectId | Yes | Copied from train for search simplicity. |
| `journeyDate` | String | Yes | `YYYY-MM-DD` in Asia/Dhaka. |
| `departureAt` | Date | Yes | Absolute UTC date-time. |
| `arrivalAt` | Date | Yes | Absolute UTC date-time, including next day if needed. |
| `fareBdt` | Number | Yes | Snapshot of `trains.fareBdt` at generation. |
| `status` | String | Yes | `scheduled` or `inactive`. |
| `createdAt` | Date | Yes | Server timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000050"),
  trainId: ObjectId("671a00000000000000000030"),
  routeId: ObjectId("671a00000000000000000020"),
  journeyDate: "2026-12-05",
  departureAt: ISODate("2026-12-05T10:30:00Z"),
  arrivalAt: ISODate("2026-12-05T15:10:00Z"),
  fareBdt: 620,
  status: "scheduled",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- Trip generation creates exactly 100 `tripSeats` documents.
- Fare is snapshotted and not rewritten by later train edits.
- `inactive` only hides a trip from new sales.

**Deferred:** P-03, the unique trip-generation guard on `{ trainId, journeyDate, departureAt }`, is deferred until scheduling rules are confirmed. It is not part of this design.

---

## 5. App-owned inventory collections

### 5.1 `tripSeats`

Purpose: one document per seat for each trip. This is the authoritative seat-state collection.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Seat document ID. |
| `tripId` | ObjectId | Yes | Reference to `trips._id`. |
| `seatNumber` | Number | Yes | Integer 1–100. |
| `status` | String | Yes | `available`, `held`, or `booked`. |
| `holdId` | ObjectId or null | Yes | Owner only while `held`; null otherwise. |
| `bookingId` | ObjectId or null | Yes | Owner only while `booked`; null otherwise. |
| `holdExpiresAt` | Date or null | Yes | Copied expiry while held; null otherwise. |
| `updatedAt` | Date | Yes | Last state-change time. |

Example, held:

```text
{
  _id: ObjectId("671a0000000000000000010c"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 12,
  status: "held",
  holdId: ObjectId("671a00000000000000000060"),
  bookingId: null,
  holdExpiresAt: ISODate("2026-11-29T08:10:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

Example, booked:

```text
{
  _id: ObjectId("671a0000000000000000010d"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 13,
  status: "booked",
  holdId: null,
  bookingId: ObjectId("671a00000000000000000070"),
  holdExpiresAt: null,
  updatedAt: ISODate("2026-11-29T08:01:30Z")
}
```

Validation rules and ownership:

- Exactly 100 documents per trip; seat numbers 1–100; no duplicates.
- Held seats are owned by `holdId`.
- Booked seats are owned by `bookingId`; `holdId` is cleared when booked.
- Legal transitions: `available → held`, `held → available`, `held → booked`, `booked → available` only through approved rollback/expiry.
- No seat-level confirmation token exists; seat writes are safe through current-state filters.

### 5.2 `holds`

Purpose: temporary 10-minute reservations and confirmation protection.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | This is the `holdId`. |
| `userId` | String | Yes | Buyer user ID from Better Auth. |
| `tripId` | ObjectId | Yes | Reference to `trips._id`. |
| `seatNumbers` | Array of Number | Yes | Selected seat numbers. |
| `bookingId` | ObjectId | Yes | Linked pending booking. |
| `status` | String | Yes | `active`, `confirmed`, `expired`, or `released`. |
| `expiresAt` | Date | Yes | Server-created time plus exactly 10 minutes. |
| `createdAt` | Date | Yes | Server timestamp. |
| `confirmationStartedAt` | Date or null | Yes | Set when confirmed payment processing starts. |
| `confirmationClaimToken` | ObjectId or null | Yes | Current confirmation owner token. |
| `confirmationLeaseExpiresAt` | Date or null | Yes | Confirmation lease expiry. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000060"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  seatNumbers: [12, 13],
  bookingId: ObjectId("671a00000000000000000070"),
  status: "active",
  expiresAt: ISODate("2026-11-29T08:10:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  confirmationStartedAt: null,
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

Validation rules:

- Expiry is application-controlled through `expiresAt`.
- No TTL index and no `cleanupAfter` field exist.
- Lazy expiry runs on availability, hold creation, checkout creation, and IPN processing.
- Confirmation protection is valid only while `confirmationLeaseExpiresAt > now`.

---

## 6. App-owned transaction collections

### 6.1 `bookings`

Purpose: pending or confirmed bookings with passenger, journey, fare, status, email, and confirmation ownership fields.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Booking ID. |
| `userId` | String | Yes | Buyer/account owner. |
| `tripId` | ObjectId | Yes | Booked trip. |
| `holdId` | ObjectId | Yes | Unique source hold. |
| `bookingReference` | String or null | Yes | Unique once assigned; null until confirmed. |
| `passengerName` | String | Yes | Required named passenger; may differ from buyer. |
| `contactEmail` | String | Yes | Confirmation email target. |
| `contactPhone` | String | Yes | Contact number. |
| `idLast4` | String or null | Yes | Optional last four digits only. |
| `boardingStationId` | ObjectId | Yes | Origin station. |
| `destinationStationId` | ObjectId | Yes | Destination station. |
| `boardingStationName` | String | Yes | Snapshot of boarding station name. |
| `destinationStationName` | String | Yes | Snapshot of destination station name. |
| `seatNumbers` | Array of Number | Yes | Selected seats. |
| `fareBdt` | Number | Yes | Per-seat fare snapshot from trip. |
| `totalFareBdt` | Number | Yes | `fareBdt × seatNumbers.length`. |
| `totalPaidBdt` | Number or null | Yes | Validated amount paid; null until success. |
| `bookingStatus` | String | Yes | `pending_payment`, `confirming`, `confirmed`, `failed`, `cancelled`, `expired`. |
| `paymentStatus` | String | Yes | `pending`, `succeeded`, `failed`, `cancelled`, `expired`, `succeeded_unfulfilled`. |
| `emailStatus` | String | Yes | `not_sent`, `sending`, `sent`, `failed`. |
| `exceptionFlag` | Boolean | Yes | True for validated success reconciled after terminalization, including hold expiry or prior failure/cancel cleanup. |
| `checkedOutAt` | Date or null | Yes | When checkout session was created. |
| `confirmedAt` | Date or null | Yes | Set by validated confirmation. |
| `createdAt` | Date | Yes | Server timestamp. |
| `updatedAt` | Date | Yes | Last state-change time. |
| `confirmationPhase` | String | Yes | `idle`, `confirming`, `post_booking`, `completed`. |
| `confirmationClaimToken` | ObjectId or null | Yes | Current confirmation owner token. |
| `confirmationStartedAt` | Date or null | Yes | When confirmation processing started. |
| `confirmationLeaseExpiresAt` | Date or null | Yes | Confirmation lease expiry. |
| `confirmationAttempts` | Number | Yes | Confirmation attempt counter. |
| `confirmationCompletedAt` | Date or null | Yes | When post-booking side effects completed. |
| `emailClaimToken` | ObjectId or null | Yes | Current email owner token. |
| `emailClaimedAt` | Date or null | Yes | Email claim start time. |
| `emailLeaseExpiresAt` | Date or null | Yes | Email lease expiry. |
| `emailAttemptCount` | Number | Yes | Bounded email retry counter. |
| `emailProviderMessageId` | String or null | Yes | Provider message ID if available. |
| `emailSentAt` | Date or null | Yes | When `sent` was recorded. |
| `emailLastError` | String or null | Yes | Last email error. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000070"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  holdId: ObjectId("671a00000000000000000060"),
  bookingReference: null,
  passengerName: "Jahanara Begum",
  contactEmail: "jahanara@example.test",
  contactPhone: "+8801700000000",
  idLast4: null,
  boardingStationId: ObjectId("671a00000000000000000010"),
  destinationStationId: ObjectId("671a00000000000000000011"),
  boardingStationName: "Dhaka Central (Fictional)",
  destinationStationName: "Chittagong Demo (Fictional)",
  seatNumbers: [12, 13],
  fareBdt: 620,
  totalFareBdt: 1240,
  totalPaidBdt: null,
  bookingStatus: "pending_payment",
  paymentStatus: "pending",
  emailStatus: "not_sent",
  exceptionFlag: false,
  checkedOutAt: null,
  confirmedAt: null,
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z"),
  confirmationPhase: "idle",
  confirmationClaimToken: null,
  confirmationStartedAt: null,
  confirmationLeaseExpiresAt: null,
  confirmationAttempts: 0,
  confirmationCompletedAt: null,
  emailClaimToken: null,
  emailClaimedAt: null,
  emailLeaseExpiresAt: null,
  emailAttemptCount: 0,
  emailProviderMessageId: null,
  emailSentAt: null,
  emailLastError: null
}
```

Validation rules:

- One booking has exactly one named passenger.
- Buyer and named passenger may differ.
- One selected seat list belongs to one hold.
- No cancellation, amendment, or refund fields exist.
- `totalFareBdt` must equal `fareBdt × seatNumbers.length`.
- Booking confirmation requires validated SSLCommerz IPN and an active protected hold.

### 6.2 `payments`

Purpose: SSLCommerz session and payment state.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Payment ID. |
| `bookingId` | ObjectId | Yes | Unique reference to booking. |
| `provider` | String | Yes | Always `sslcommerz`. |
| `environment` | String | Yes | Always `sandbox`. |
| `tranId` | String | Yes | Unique gateway transaction ID. |
| `sessionKey` | String or null | Yes | SSLCommerz session key from initiation. |
| `validationId` | String or null | Yes | SSLCommerz `val_id` after validation. |
| `bankTranId` | String or null | Yes | Bank transaction ID for logs. |
| `amountBdt` | Number | Yes | Must equal `bookings.totalFareBdt`. |
| `currency` | String | Yes | Always `BDT`. |
| `status` | String | Yes | `pending`, `succeeded`, `failed`, `cancelled`, `expired`, `succeeded_unfulfilled`. |
| `confirmationClaimToken` | ObjectId or null | Yes | Current confirmation owner token. |
| `confirmationLeaseExpiresAt` | Date or null | Yes | Lease for payment ownership. |
| `createdAt` | Date | Yes | Server timestamp. |
| `updatedAt` | Date | Yes | Last update. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000080"),
  bookingId: ObjectId("671a00000000000000000070"),
  provider: "sslcommerz",
  environment: "sandbox",
  tranId: "RAIL-20261129-ABC123",
  sessionKey: "sessionkey-from-sslcommerz",
  validationId: null,
  bankTranId: null,
  amountBdt: 1240,
  currency: "BDT",
  status: "pending",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  createdAt: ISODate("2026-11-29T08:00:10Z"),
  updatedAt: ISODate("2026-11-29T08:00:10Z")
}
```

Validation rules:

- No card number, CVC, or bank-detail fields exist.
- `amountBdt` must equal the booking total.
- A succeeded payment is never reverted to pending.
- A terminal `failed`, `cancelled`, or `expired` payment may move one way to `succeeded_unfulfilled` when a later validated success is reconciled after terminalization, including after hold expiry or prior failure/cancel terminalization.
- Ownership transfer for an already-succeeded payment requires revalidation and matching `validationId`, `amountBdt`, and `currency`.

**Deferred:** P-05, the `payments.status` index, is deferred.

### 6.3 `paymentNotifications`

Purpose: validated IPN claims and idempotency log. Not a queue.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Notification record ID. |
| `validationId` | String | Yes | Unique SSLCommerz `val_id`. |
| `tranId` | String | Yes | Gateway transaction ID. |
| `bookingId` | ObjectId | Yes | Linked booking for reconciliation. |
| `holdId` | ObjectId | Yes | Linked hold for reconciliation. |
| `rawStatus` | String | Yes | Gateway-reported status such as `VALIDATED`. |
| `status` | String | Yes | `processing`, `processed`, `ignored_late_success`. |
| `amountBdt` | Number | Yes | Validated amount. |
| `claimToken` | ObjectId | Yes | Current processing owner token. |
| `claimedAt` | Date | Yes | Current claim start time. |
| `leaseExpiresAt` | Date | Yes | Processing lease expiry. |
| `attempts` | Number | Yes | Processing attempt counter. |
| `lastError` | String or null | Yes | Last processing error. |
| `completedAt` | Date or null | Yes | Finalization time. |
| `receivedAt` | Date | Yes | Server receive time. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000090"),
  validationId: "val_abc123",
  tranId: "RAIL-20261129-ABC123",
  bookingId: ObjectId("671a00000000000000000070"),
  holdId: ObjectId("671a00000000000000000060"),
  rawStatus: "VALIDATED",
  status: "processing",
  amountBdt: 1240,
  claimToken: ObjectId("671a00000000000000000091"),
  claimedAt: ISODate("2026-11-29T08:01:20Z"),
  leaseExpiresAt: ISODate("2026-11-29T08:06:20Z"),
  attempts: 1,
  lastError: null,
  completedAt: null,
  receivedAt: ISODate("2026-11-29T08:01:20Z")
}
```

Validation rules:

- Insert only after Order Validation API confirms `VALID` or `VALIDATED`.
- Duplicate `validationId` means already handled; return `200` without repeated work.
- Normal mutations require active lease: `leaseExpiresAt > now`.
- Reclaim is allowed only for expired claim with matching old token.

---

## 7. Fields deliberately absent

The following do not exist in this design:

- TTL index or `cleanupAfter`.
- Seat confirmation token or seat confirmation lease.
- Stripe session ID, PaymentIntent ID, event ID, or Stripe signature secret.
- Card number, CVC, bank details, or full ID number.
- Cancellation, refund, waitlist, RAC, quota, or seat-class fields.
- Capacity field.
- `emailAttempts` array; email retries use bounded scalar counters only.

---

## 8. Consistency note

This document uses the final approved decision that seat safety is based on current seat state plus `holdId`/`bookingId`, while claim tokens and leases govern booking, hold protection, payment, email, and notification side effects.
