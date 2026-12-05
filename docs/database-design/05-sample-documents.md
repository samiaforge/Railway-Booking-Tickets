# Database Design 05 — Sample Documents

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Approved database design |
| Scope | Documentation only. No schemas, models, seed scripts, or application code. |
| Source | Approved Stage 05 database design review; `01-collection-design.md` through `04-booking-and-seat-reservation-logic.md` |

---

## 1. Purpose

These are fictional, illustrative documents. They show field names, BSON shapes, references, and state transitions only. They are not seed data and must not be copied into implementation.

All data is fictional and not affiliated with Bangladesh Railway. SSLCommerz values are sandbox-only.

---

## 2. Conventions

- BDT amounts are stored as integer minor units (poisha).
- SSLCommerz receives a two-decimal BDT string derived from poisha by exact integer conversion; `124000` poisha becomes `1240.00`.
- Times are stored as UTC `ISODate`; journey date is a `YYYY-MM-DD` string in `Asia/Dhaka`.
- User IDs from Better Auth are stored as strings in app collections.
- App references to catalogue/inventory documents use ObjectId values.

---

## 3. Shared reference IDs

| Entity | ID |
| --- | --- |
| Passenger user | `671a00000000000000000001` |
| Operator user | `671a00000000000000000002` |
| Admin user | `671a00000000000000000003` |
| Station DKA | `671a00000000000000000010` |
| Station CTG | `671a00000000000000000011` |
| Route | `671a00000000000000000020` |
| Train | `671a00000000000000000030` |
| Schedule | `671a00000000000000000040` |
| Trip | `671a00000000000000000050` |
| Hold | `671a00000000000000000060` |
| Booking | `671a00000000000000000070` |
| Payment | `671a00000000000000000080` |
| Notification | `671a00000000000000000090` |
| Seat 12 | `671a0000000000000000010c` |
| Seat 13 | `671a0000000000000000010d` |
| Better Auth session | `671a000000000000000000a1` |
| Better Auth account | `671a000000000000000000a2` |
| Better Auth verification | `671a000000000000000000a3` |
| Better Auth JWKS | `671a000000000000000000a4` |
| Notification claim token | `671a00000000000000000091` |

Two point-in-time snapshots are shown below:

- **Snapshot A:** after IPN validation and notification insert, before confirmation side effects. Seats are held; booking and payment are still pending.
- **Snapshot B:** after confirmation, email handling, and final cleanup. The same IDs are used; this is a later state, not simultaneous with Snapshot A.

---

## 4. Better Auth-owned collections

These collections are shown for reference only. Custom code must not hand-write them.

### 4.1 `user` — passenger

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

### 4.2 `user` — operator

```text
{
  _id: ObjectId("671a00000000000000000002"),
  name: "Demo Operator",
  email: "operator@example.test",
  role: "operator",
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 4.3 `user` — admin

```text
{
  _id: ObjectId("671a00000000000000000003"),
  name: "Demo Admin",
  email: "admin@example.test",
  role: "admin",
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 4.4 `session`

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

### 4.5 `account`

```text
{
  _id: ObjectId("671a000000000000000000a2"),
  userId: "671a00000000000000000001",
  providerId: "credential",
  accountId: "671a00000000000000000001"
}
```

### 4.6 `verification`

```text
{
  _id: ObjectId("671a000000000000000000a3"),
  identifier: "passenger@example.test",
  value: "verification-token-value",
  expiresAt: ISODate("2026-11-29T09:00:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 4.7 `jwks`

```text
{
  _id: ObjectId("671a000000000000000000a4"),
  publicKey: "public-key-value",
  privateKey: "private-key-value",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

---

## 5. App-owned catalogue collections

### 5.1 `stations` — DKA

```text
{
  _id: ObjectId("671a00000000000000000010"),
  code: "DKA",
  name: "Dhaka Central (Fictional)",
  city: "Dhaka",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 5.2 `stations` — CTG

```text
{
  _id: ObjectId("671a00000000000000000011"),
  code: "CTG",
  name: "Chittagong Demo (Fictional)",
  city: "Chittagong",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 5.3 `routes`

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

Routes remain an Admin-managed ordered station catalogue. Trains and trips do not store a route reference.

### 5.4 `trains`

```text
{
  _id: ObjectId("671a00000000000000000030"),
  name: "Suborno Demo Express",
  number: "701",
  origin: "Dhaka",
  destination: "Chittagong",
  departureTime: "16:30",
  arrivalTime: "21:10",
  timezone: "Asia/Dhaka",
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  capacity: 100,
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 5.5 `schedules`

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

### 5.6 `trips`

```text
{
  _id: ObjectId("671a00000000000000000050"),
  trainId: ObjectId("671a00000000000000000030"),
  origin: "Dhaka",
  destination: "Chittagong",
  originStationId: ObjectId("671a00000000000000000010"),
  destinationStationId: ObjectId("671a00000000000000000011"),
  journeyDate: "2026-12-05",
  departureAt: ISODate("2026-12-05T10:30:00Z"),
  arrivalAt: ISODate("2026-12-05T15:10:00Z"),
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  status: "scheduled",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

`departureAt` and `arrivalAt` are UTC values displayed as `16:30` and `21:10` in `Asia/Dhaka`.

---

## 6. Snapshot A — active hold, pending payment

This snapshot shows the state after a validated IPN has inserted the notification but before confirmation side effects.

### 6.1 `tripSeats` — seat 12, held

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

### 6.2 `tripSeats` — seat 13, held

```text
{
  _id: ObjectId("671a0000000000000000010d"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 13,
  status: "held",
  holdId: ObjectId("671a00000000000000000060"),
  bookingId: null,
  holdExpiresAt: ISODate("2026-11-29T08:10:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 6.3 `holds`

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

### 6.4 `bookings`

```text
{
  _id: ObjectId("671a00000000000000000070"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  holdId: ObjectId("671a00000000000000000060"),
  bookingReference: null,
  contactEmail: "jahanara@example.test",
  contactPhone: "+8801700000000",
  passengers: [
    {
      seatNumber: 12,
      name: "Jahanara Begum",
      age: 34,
      gender: "female",
      idType: "nid",
      idLast4: "1234"
    },
    {
      seatNumber: 13,
      name: "Rahim Uddin",
      age: 40,
      gender: "male",
      idType: null,
      idLast4: null
    }
  ],
  boardingStationId: ObjectId("671a00000000000000000010"),
  destinationStationId: ObjectId("671a00000000000000000011"),
  boardingStationName: "Dhaka Central (Fictional)",
  destinationStationName: "Chittagong Demo (Fictional)",
  seatNumbers: [12, 13],
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  totalFareMinor: 124000,
  totalPaidMinor: null,
  bookingStatus: "pending_payment",
  paymentStatus: "pending",
  emailStatus: "not_sent",
  exceptionFlag: false,
  checkedOutAt: ISODate("2026-11-29T08:00:10Z"),
  confirmedAt: null,
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:10Z"),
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

`totalFareMinor` is `62000 × 2 = 124000` poisha, displayed as `1240.00` BDT.

### 6.5 `payments`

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
  amountMinor: 124000,
  currency: "BDT",
  status: "pending",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  createdAt: ISODate("2026-11-29T08:00:10Z"),
  updatedAt: ISODate("2026-11-29T08:00:10Z")
}
```

The gateway-facing amount string for this payment is `1240.00`; the stored value is integer `124000` poisha.

### 6.6 `paymentNotifications`

```text
{
  _id: ObjectId("671a00000000000000000090"),
  validationId: "val_abc123",
  tranId: "RAIL-20261129-ABC123",
  bookingId: ObjectId("671a00000000000000000070"),
  holdId: ObjectId("671a00000000000000000060"),
  rawStatus: "VALIDATED",
  status: "processing",
  amountMinor: 124000,
  claimToken: ObjectId("671a00000000000000000091"),
  claimedAt: ISODate("2026-11-29T08:01:20Z"),
  leaseExpiresAt: ISODate("2026-11-29T08:06:20Z"),
  attempts: 1,
  lastError: null,
  completedAt: null,
  receivedAt: ISODate("2026-11-29T08:01:20Z")
}
```

The notification record is an idempotency log, not a queue. Further mutation requires `claimToken` ownership and an active `leaseExpiresAt`.

---

## 7. Snapshot B — confirmed after final cleanup

This snapshot shows the same references after validated confirmation, email handling, and final cleanup. It is a later state and must not be read as simultaneous with Snapshot A.

### 7.1 `tripSeats` — seat 12, booked

```text
{
  _id: ObjectId("671a0000000000000000010c"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 12,
  status: "booked",
  holdId: null,
  bookingId: ObjectId("671a00000000000000000070"),
  holdExpiresAt: null,
  updatedAt: ISODate("2026-11-29T08:02:00Z")
}
```

### 7.2 `tripSeats` — seat 13, booked

```text
{
  _id: ObjectId("671a0000000000000000010d"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 13,
  status: "booked",
  holdId: null,
  bookingId: ObjectId("671a00000000000000000070"),
  holdExpiresAt: null,
  updatedAt: ISODate("2026-11-29T08:02:00Z")
}
```

Booked seats are owned by `bookingId`; `holdId` is cleared.

### 7.3 `holds`

```text
{
  _id: ObjectId("671a00000000000000000060"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  seatNumbers: [12, 13],
  bookingId: ObjectId("671a00000000000000000070"),
  status: "confirmed",
  expiresAt: ISODate("2026-11-29T08:10:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  confirmationStartedAt: ISODate("2026-11-29T08:01:25Z"),
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

The confirmation fields are cleared only after final cleanup. The historical `confirmationStartedAt` remains.

### 7.4 `bookings`

```text
{
  _id: ObjectId("671a00000000000000000070"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  holdId: ObjectId("671a00000000000000000060"),
  bookingReference: "RWL7K2",
  contactEmail: "jahanara@example.test",
  contactPhone: "+8801700000000",
  passengers: [
    {
      seatNumber: 12,
      name: "Jahanara Begum",
      age: 34,
      gender: "female",
      idType: "nid",
      idLast4: "1234"
    },
    {
      seatNumber: 13,
      name: "Rahim Uddin",
      age: 40,
      gender: "male",
      idType: null,
      idLast4: null
    }
  ],
  boardingStationId: ObjectId("671a00000000000000000010"),
  destinationStationId: ObjectId("671a00000000000000000011"),
  boardingStationName: "Dhaka Central (Fictional)",
  destinationStationName: "Chittagong Demo (Fictional)",
  seatNumbers: [12, 13],
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  totalFareMinor: 124000,
  totalPaidMinor: 124000,
  bookingStatus: "confirmed",
  paymentStatus: "succeeded",
  emailStatus: "sent",
  exceptionFlag: false,
  checkedOutAt: ISODate("2026-11-29T08:00:10Z"),
  confirmedAt: ISODate("2026-11-29T08:02:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:02:30Z"),
  confirmationPhase: "completed",
  confirmationClaimToken: null,
  confirmationStartedAt: ISODate("2026-11-29T08:01:25Z"),
  confirmationLeaseExpiresAt: null,
  confirmationAttempts: 1,
  confirmationCompletedAt: ISODate("2026-11-29T08:02:30Z"),
  emailClaimToken: null,
  emailClaimedAt: ISODate("2026-11-29T08:02:05Z"),
  emailLeaseExpiresAt: null,
  emailAttemptCount: 1,
  emailProviderMessageId: "smtp-example-001",
  emailSentAt: ISODate("2026-11-29T08:02:10Z"),
  emailLastError: null
}
```

### 7.5 `payments`

```text
{
  _id: ObjectId("671a00000000000000000080"),
  bookingId: ObjectId("671a00000000000000000070"),
  provider: "sslcommerz",
  environment: "sandbox",
  tranId: "RAIL-20261129-ABC123",
  sessionKey: "sessionkey-from-sslcommerz",
  validationId: "val_abc123",
  bankTranId: "BANK-DEMO-001",
  amountMinor: 124000,
  currency: "BDT",
  status: "succeeded",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  createdAt: ISODate("2026-11-29T08:00:10Z"),
  updatedAt: ISODate("2026-11-29T08:02:30Z")
}
```

### 7.6 `paymentNotifications`

```text
{
  _id: ObjectId("671a00000000000000000090"),
  validationId: "val_abc123",
  tranId: "RAIL-20261129-ABC123",
  bookingId: ObjectId("671a00000000000000000070"),
  holdId: ObjectId("671a00000000000000000060"),
  rawStatus: "VALIDATED",
  status: "processed",
  amountMinor: 124000,
  claimToken: ObjectId("671a00000000000000000091"),
  claimedAt: ISODate("2026-11-29T08:01:20Z"),
  leaseExpiresAt: ISODate("2026-11-29T08:06:20Z"),
  attempts: 1,
  lastError: null,
  completedAt: ISODate("2026-11-29T08:02:40Z"),
  receivedAt: ISODate("2026-11-29T08:01:20Z")
}
```

A duplicate IPN with the same `validationId` returns `200` and performs no repeated side effects.

---

## 8. Illustrative late-success exception

If the same validated IPN arrives after the hold expired, the booking remains terminal and the exception is recorded. No ticket is created.

```text
booking:
  bookingStatus: "expired"
  paymentStatus: "succeeded_unfulfilled"
  exceptionFlag: true

payment:
  status: "succeeded_unfulfilled"
  validationId: "val_abc123"

paymentNotifications:
  status: "ignored_late_success"

tripSeats:
  seat 12 and seat 13 are available, with holdId and bookingId cleared
```

No refund collection, cancellation collection, or amendment field is created.

---

## 9. Fields deliberately not shown

The sample documents intentionally contain no:

- TTL index or `cleanupAfter` field;
- seat confirmation token or seat confirmation lease;
- Stripe session ID, PaymentIntent ID, event ID, or webhook signature secret;
- card number, CVC, full ID number, or bank-detail field;
- editable capacity field; fixed `trains.capacity: 100` is shown instead;
- `trains.routeId`, `trains.fareBdt`, `trains.description`, or `trains.confirmedCount`;
- `trips.routeId`, `trips.fareBdt`, or `trips.confirmedCount`;
- `fareBdt`, `totalFareBdt`, `totalPaidBdt`, or `amountBdt`;
- class, quota, RAC, or waitlist field;
- `emailAttempts` array;
- cancellation, refund, or amendment collection.

---

## 10. Consistency note

All ObjectId references, station endpoint references, fare snapshots, station-name snapshots, BDT poisha amounts, status values, and ownership fields in these samples match the approved rules in `01-collection-design.md` through `04-booking-and-seat-reservation-logic.md`. Snapshot A and Snapshot B are separate points in time for the same fictional booking.
