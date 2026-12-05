# Database Design 03 — Indexes and Constraints

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Approved database design |
| Scope | Documentation only. No schemas, models, seed scripts, or application code. |
| Source | Approved Stage 05 database design review; `01-collection-design.md`; `02-relationships-and-data-model.md` |

---

## 1. Index policy

1. **Better Auth owns its indexes.** The app must not create, rebuild, or hand-write indexes on `user`, `session`, `account`, `verification`, or `jwks`.
2. **App-owned indexes are created only for the collections listed in section 3.**
3. **No multi-document transactions are used.** Safety comes from the approved unique indexes and atomic conditional single-document updates.
4. **No TTL index exists.** Hold expiry is application-controlled through `expiresAt` and lazy cleanup.
5. **P-03 and P-05 are deferred.** Their index specifications are recorded but not created.
6. **No duplicate seat documents.** `{ tripId: 1, seatNumber: 1 }` unique is mandatory.

---

## 2. Better Auth-owned index and constraint notes

The following are semantic constraints owned by Better Auth. The exact index names and specifications are adapter/plugin-managed and are not defined by the app.

| Collection | Better Auth-managed constraint | App responsibility |
| --- | --- | --- |
| `user` | Unique login email; role managed by admin plugin | Read identity/role through Better Auth APIs only; never write `role` from custom endpoints |
| `session` | Session token lookup; user lookup; expiry managed by adapter | Read session through Better Auth APIs only |
| `account` | Provider account identity managed by adapter | Never read or write password material |
| `verification` | Verification identifier/value lookup managed by adapter | Never hand-write verification documents |
| `jwks` | Public-key lookup managed by JWT plugin | Verify JWTs using Better Auth JWKS; never hand-write keys |

---

## 3. App-owned indexes

### 3.1 Catalogue indexes

| Collection | Index specification | Type | Purpose |
| --- | --- | --- | --- |
| `stations` | `{ code: 1 }` | unique | Prevent duplicate station codes |
| `routes` | `{ name: 1 }` | unique | Prevent duplicate route names |
| `trains` | `{ number: 1 }` | unique | Prevent duplicate train numbers |
| `schedules` | `{ trainId: 1, active: 1 }` | normal | Find active schedules for trip generation |
| `trips` | `{ trainId: 1, journeyDate: 1 }` | normal | Train/date lookup |
| `trips` | `{ journeyDate: 1, status: 1 }` | normal | Public search by date and saleable status |
| `trips` | `{ originStationId: 1, destinationStationId: 1, journeyDate: 1, status: 1 }` | normal | Public search by endpoint stations, date, and saleable status |

### 3.2 Seat and hold indexes

| Collection | Index specification | Type | Purpose |
| --- | --- | --- | --- |
| `tripSeats` | `{ tripId: 1, seatNumber: 1 }` | **unique, mandatory** | One document per seat number per trip |
| `tripSeats` | `{ tripId: 1, status: 1 }` | normal | Availability counts and seat maps |
| `tripSeats` | `{ holdId: 1 }` | sparse | Find seats currently held by a hold |
| `tripSeats` | `{ holdExpiresAt: 1, status: 1 }` | sparse | Support held-seat expiry inspection |
| `holds` | `{ expiresAt: 1, status: 1 }` | normal | Lazy-expiry candidate scan |
| `holds` | `{ userId: 1, status: 1 }` | normal | Buyer hold lookup |
| `holds` | `{ tripId: 1, status: 1 }` | normal | Trip hold lookup |

Notes:

- The `tripSeats` seat unique index is not deferred and must not be omitted.
- The index specifications above are recorded exactly as approved; this document does not redefine their MongoDB configuration details.

### 3.3 Booking and payment indexes

| Collection | Index specification | Type | Purpose |
| --- | --- | --- | --- |
| `bookings` | `{ userId: 1, createdAt: -1 }` | normal | Passenger history, newest first |
| `bookings` | `{ bookingReference: 1 }` with `partialFilterExpression: { bookingReference: { $type: "string" } }` | unique partial | Unique reference once confirmed; null before confirmation is allowed |
| `bookings` | `{ tripId: 1, createdAt: -1 }` | normal | Operator trip booking view |
| `bookings` | `{ holdId: 1 }` | unique | One booking per source hold |
| `bookings` | `{ exceptionFlag: 1 }` | sparse | Admin exception lookup |
| `payments` | `{ bookingId: 1 }` | unique | One payment document per booking |
| `payments` | `{ tranId: 1 }` | unique | SSLCommerz transaction correlation |
| `payments` | `{ validationId: 1 }` with `partialFilterExpression: { validationId: { $type: "string" } }` | unique partial | Store a `val_id` at most once; null before validation is allowed |
| `paymentNotifications` | `{ validationId: 1 }` | unique | IPN idempotency key |
| `paymentNotifications` | `{ tranId: 1 }` | normal | Accepted P-02 index for transaction-level lookup |

Notes:

- P-02 is accepted: `{ tranId: 1 }` is a non-unique index on `paymentNotifications`.
- `payments.status` has **no** index in this design because P-05 is deferred.
- `bookingReference` and `validationId` use unique partial indexes; their filters are defined in section 4.1.

---

## 4. Deferred indexes

| ID | Deferred specification | Reason | Current status |
| --- | --- | --- | --- |
| P-03 | `trips`: unique `{ trainId: 1, journeyDate: 1, departureAt: 1 }` | Unique trip-generation guard remains deferred until scheduling rules are confirmed | **Deferred; not created** |
| P-05 | `payments`: `{ status: 1 }` | Payment status index remains deferred | **Deferred; not created** |

These specifications are recorded for governance only. They must not be treated as active indexes.

### 4.1 Resolved index configuration

The approved design uses unique partial indexes for `{ bookingReference: 1 }` on `bookings` and `{ validationId: 1 }` on `payments`. Each index uses `partialFilterExpression` on its own field with `{ $type: "string" }`, so only assigned string values are indexed. The fields remain present as `null` before assignment, and multiple unassigned documents do not collide. This replaces the earlier sparse-index labels because MongoDB sparse indexes include present `null` values.

---

## 5. Validation rules by collection

### 5.1 Better Auth-owned collections

- Custom code must not hand-write `user`, `session`, `account`, `verification`, or `jwks`.
- Public registration always creates `role: "passenger"`.
- Only Better Auth admin endpoints may change `role`.
- No custom password hash, JWT secret, or card field is stored by app code.

### 5.2 `stations`

- `code` is a non-empty uppercase string and unique.
- `name` and `city` are non-empty strings.
- All station data is fictional.

### 5.3 `routes`

- `name` is unique.
- `stops` contains at least two distinct `stationId` values.
- `stops[].order` starts at 1, is sequential, and has no gaps.
- Routes remain an Admin-managed ordered station catalogue used to validate ordered journey paths.
- Public search uses trip station endpoints and does not traverse a route reference on trains or trips.

### 5.4 `trains`

- `number` is a unique non-empty string.
- `name`, `origin`, and `destination` are non-empty strings.
- `departureTime` and `arrivalTime` use `HH:mm` in `Asia/Dhaka`.
- `timezone` is fixed to `Asia/Dhaka`.
- `fare` contains exactly `amountMinor` and `currency`; `fare.amountMinor` is a positive integer in poisha and `fare.currency` is `BDT`.
- Fare is fixed per train. No segment, route, date, class, quota, or passenger-type fare exists.
- `capacity` is fixed at `100` and is not editable.
- `routeId`, `fareBdt`, `description`, and `confirmedCount` do not exist.
- Editing `fare.amountMinor` affects only trips generated afterwards.

### 5.5 `schedules`

- `trainId` references an existing train.
- `daysOfWeek` contains integers from 0 through 6, where 0 is Sunday.
- `departureTime` and `arrivalTime` use `HH:mm` in `Asia/Dhaka`.
- `arrivalDayOffset` is `0` or `1`.
- `active` is a boolean.

### 5.6 `trips`

- `trainId` references an existing train.
- `origin` and `destination` are readable snapshots copied from the train.
- `originStationId` and `destinationStationId` reference existing, distinct stations and are resolved from the train endpoint information at generation.
- Route order may be used to validate that the origin station precedes the destination station.
- `journeyDate` is a `YYYY-MM-DD` string in `Asia/Dhaka`.
- `departureAt` and `arrivalAt` are UTC `Date` values.
- `fare` is a snapshot of `trains.fare`; `fare.amountMinor` is a positive integer in poisha and `fare.currency` is `BDT`.
- `status` is `scheduled` or `inactive`; `inactive` hides the trip from new sales only.
- Trip generation creates exactly 100 `tripSeats` documents.
- `routeId`, `fareBdt`, and `confirmedCount` do not exist.
- Referenced trips are not hard-deleted.

### 5.7 `tripSeats`

- `seatNumber` is an integer from 1 through 100.
- `{ tripId, seatNumber }` is unique.
- `status` is `available`, `held`, or `booked`.
- Owner invariants:

| `status` | `holdId` | `bookingId` | `holdExpiresAt` |
| --- | --- | --- | --- |
| `available` | null | null | null |
| `held` | required ObjectId | null | required Date |
| `booked` | null | required ObjectId | null |

- No seat-level confirmation token or seat-level confirmation lease exists.
- Writes must match current `status` and owner fields; see `04-booking-and-seat-reservation-logic.md`.

### 5.8 `holds`

- `userId` is the Better Auth user ID string of the buyer.
- `tripId` references the trip.
- `seatNumbers` contains unique integers from 1 through 100 and matches `bookings.seatNumbers`.
- `bookingId` references the linked booking.
- `expiresAt` is exactly ten minutes after server-created `createdAt`.
- `status` is `active`, `confirmed`, `expired`, or `released`.
- `confirmationClaimToken` and `confirmationLeaseExpiresAt` are both null when unprotected and both non-null while protected.
- Terminal cleanup clears both confirmation token and lease.
- No TTL index and no `cleanupAfter` field exist.

### 5.9 `bookings`

- `userId` is the buyer user ID string.
- `holdId` is unique and references the source hold.
- One booking has one passenger per selected seat; each `passengers[].seatNumber` matches `seatNumbers` exactly (same set, no duplicates, no extras).
- `passengers[].name` is required and trimmed; `age` is an integer 1-120; `gender` is `female`, `male`, or `other`.
- `passengers[].idType` is optional (`nid` or `birth_registration`) and `passengers[].idLast4` is optional last four digits only; no full ID number is stored.
- Buyer and passengers may differ; `contactEmail` and `contactPhone` are booking-level contact fields.
- `boardingStationId` and `destinationStationId` equal `trips.originStationId` and `trips.destinationStationId`.
- `boardingStationName` and `destinationStationName` are snapshots from the referenced stations.
- `seatNumbers` is the sorted canonical seat list and matches `holds.seatNumbers`.
- `fare` is the `{ amountMinor, currency }` snapshot from the trip; `fare.amountMinor` is in poisha and `fare.currency` is `BDT`.
- `totalFareMinor` must equal `fare.amountMinor � seatNumbers.length`.
- `totalPaidMinor` is null until validated success, then stores the validated integer poisha amount.
- `bookingStatus` is `pending_payment`, `confirming`, `confirmed`, `failed`, `cancelled`, or `expired`.
- `paymentStatus` is `pending`, `succeeded`, `failed`, `cancelled`, `expired`, or `succeeded_unfulfilled`.
- `emailStatus` is `not_sent`, `sending`, `sent`, or `failed`.
- `bookingReference` is null before confirmation and unique uppercase once assigned.
- `exceptionFlag` is true for validated success reconciled after terminalization, including hold expiry or prior failure/cancel cleanup.
- `confirmationPhase` is `idle`, `confirming`, `post_booking`, or `completed`.
- Confirmation token and lease are retained after `confirmed` until final cleanup, then cleared.
- Email retries use bounded scalar counters; no `emailAttempts` array exists.
- No cancellation, amendment, refund, capacity, class, quota, RAC, or waitlist field exists.
### 5.10 `payments`

- `provider` is always `sslcommerz`.
- `environment` is always `sandbox`.
- `currency` is always `BDT`.
- `tranId` is unique.
- `amountMinor` is an integer in poisha and must equal `bookings.totalFareMinor`.
- The gateway receives a two-decimal BDT string derived by exact integer conversion; for example, `124000` poisha becomes `"1240.00"`.
- Client-supplied amounts are never accepted.
- `status` is `pending`, `succeeded`, `failed`, `cancelled`, `expired`, or `succeeded_unfulfilled`.
- A succeeded payment is never reverted to `pending`.
- A terminal `failed`, `cancelled`, or `expired` payment may move one way to `succeeded_unfulfilled` when a later validated success is reconciled after terminalization, including after hold expiry or prior failure/cancel terminalization.
- Ownership transfer for an already-succeeded payment requires revalidation and matching `validationId`, `amountMinor`, and `currency`.
- No card number, CVC, or bank-detail fields exist.
- P-05 `payments.status` index is deferred.

### 5.11 `paymentNotifications`

- Insert only after the sandbox Order Validation API confirms `VALID` or `VALIDATED`.
- `validationId` is unique and is the idempotency key.
- `rawStatus` records the gateway-reported status.
- `status` is `processing`, `processed`, or `ignored_late_success`.
- `amountMinor` is the validated integer poisha amount and must match the payment/booking total.
- `claimToken`, `claimedAt`, and `leaseExpiresAt` are required; normal mutations require `leaseExpiresAt > now`.
- Reclaim is allowed only for an expired claim with the matching old token.
- This collection is an idempotency log, not a queue.

---

## 6. Legal state transitions

### 6.1 `tripSeats`

```text
available → held      hold creation with holdId and holdExpiresAt
held      → available rollback or lazy expiry with matching holdId
held      → booked    confirmation with matching holdId; holdId cleared
booked    → available rollback/lazy cleanup with matching bookingId
```

No other seat transition is valid.

### 6.2 `holds`

```text
active    → confirmed    validated confirmation completed
active    → expired      lazy expiry after hold expiry or expired lease reclaim
active    → released     failed/cancelled rollback
expired   → cleanup continues; no hold write required after crash
released  → cleanup continues; no hold write required after crash
confirmed → no lazy-expiry or rollback seat release
```

### 6.3 `bookings`

```text
bookingStatus:
pending_payment → confirming → confirmed
pending_payment → failed | cancelled | expired
confirming      → failed | expired
confirmed       → terminal; no rollback/lazy seat release

confirmationPhase:
idle → confirming → post_booking → completed
```

### 6.4 `payments`

```text
pending → succeeded
pending → failed | cancelled | expired
pending → succeeded_unfulfilled   validated success reconciled after terminalization
failed | cancelled | expired → succeeded_unfulfilled   validated late success after terminal failure
succeeded has no revert path
```

### 6.5 `paymentNotifications`

```text
processing → processed
processing → ignored_late_success
```

### 6.6 Email status on `bookings`

```text
not_sent → sending → sent
not_sent → sending → failed
failed   → sending → sent | failed   bounded reclaim only
```

---

## 7. Constraint enforcement notes

- Unique indexes are the final guard against duplicate station codes, route names, train numbers, seats, booking references, booking-to-hold links, payment-to-booking links, `tranId`, and `val_id`.
- Conditional updates are the final guard against stale ownership. Every mutating worker must include the current state and owner/lease condition in its filter.
- Because there are no multi-document transactions, partial progress is expected; compensating cleanup must be idempotent.
- Referenced records must exist before writes; MongoDB does not enforce foreign keys.
- All validation and state rules in this document preserve the approved no-transaction, no-TTL, SSLCommerz-sandbox-only design.
