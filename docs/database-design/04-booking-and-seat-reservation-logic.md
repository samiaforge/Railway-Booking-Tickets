# Database Design 04 — Booking and Seat Reservation Logic

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Approved database design |
| Scope | Documentation only. No schemas, models, seed scripts, or application code. |
| Source | Approved Stage 05 database design review; `01-collection-design.md`; `02-relationships-and-data-model.md`; `03-indexes-and-constraints.md` |

---

## 1. Safety model

There are **no multi-document transactions** on MongoDB Atlas M0. Safety comes from:

1. Atomic single-document conditional updates.
2. Mandatory unique indexes, especially `{ tripId: 1, seatNumber: 1 }` on `tripSeats`.
3. Unique indexes for `bookings.holdId`, `payments.bookingId`, `payments.tranId`, and `paymentNotifications.validationId`, plus the approved unique partial index configuration for `bookings.bookingReference` and `payments.validationId` recorded in `03-indexes-and-constraints.md`.
4. Idempotent compensating cleanup.
5. Token-and-lease ownership for booking, hold, payment, email, and notification side effects.
6. Application-controlled lazy expiry through `expiresAt`. There is no TTL index and no `cleanupAfter` field.

A mutable operation must include the current state and owner condition in its filter. A worker must never write based only on an earlier read.

---

## 2. Seat ownership rules

### 2.1 Authoritative seat states

`tripSeats` is the only authoritative seat inventory collection. Confirmed seat counts are derived from `tripSeats`; no `confirmedCount` is stored on `trains` or `trips`.

| Seat `status` | Owner field | Required companion fields |
| --- | --- | --- |
| `available` | none | `holdId: null`, `bookingId: null`, `holdExpiresAt: null` |
| `held` | `holdId` | `bookingId: null`, `holdExpiresAt` set |
| `booked` | `bookingId` | `holdId: null`, `holdExpiresAt: null` |

Rule: **held seats are owned by `holdId`; booked seats are owned by `bookingId`.** When a seat is converted from held to booked, `holdId` is cleared.

There is **no seat-level confirmation token and no seat-level confirmation lease**. Seat writes are protected by matching the current seat state and the current owner field. Higher-level confirmation ownership is enforced on `bookings`, `holds`, and `payments` before the seat update is attempted.

### 2.2 Hold creation

Seat numbers are sorted ascending by the server. For each requested seat:

```text
filter: {
  tripId: tripId,
  seatNumber: seatNumber,
  status: "available"
}
update: {
  status: "held",
  holdId: holdId,
  bookingId: null,
  holdExpiresAt: expiresAt,
  updatedAt: now
}
```

If every update succeeds, insert:

- one `holds` document with `_id = holdId`, `expiresAt = now + 10 minutes`, `status: "active"`;
- one `bookings` document with `holdId = holdId`, `bookingStatus: "pending_payment"`, `paymentStatus: "pending"`.

Before writing the booking, the backend validates:

- `passengers` contains exactly one passenger per selected seat; each `passengers[].seatNumber` matches `seatNumbers` exactly (same set, no duplicates, no extras).
- each passenger has required `name`, `age` (integer, 1-120), `gender` (`female|male|other`), and optional `idType` (`nid|birth_registration|null`) + `idLast4` (last 4 digits only, or null). No full ID number is accepted.
- booking contact fields (`contactEmail`, `contactPhone`) are present.
- the requested `boardingStationId` and `destinationStationId` equal `trips.originStationId` and `trips.destinationStationId`.

It copies `trips.fare` into `bookings.fare` and computes `totalFareMinor = fare.amountMinor � seatNumbers.length` using integer arithmetic. Fare, station snapshots, totals, and ownership are never accepted from the browser.

If any seat update fails or is skipped, release only the seats that carry this new `holdId`:

```text
filter: {
  tripId: tripId,
  status: "held",
  holdId: holdId
}
update: {
  status: "available",
  holdId: null,
  bookingId: null,
  holdExpiresAt: null,
  updatedAt: now
}
```

Return `SEAT_TAKEN` or `PARTIAL_SEATS`. This is compensating cleanup, not a MongoDB transaction.

### 2.3 Held-to-booked conversion

This update is attempted only after validated success and active booking/hold/payment ownership.

```text
filter: {
  tripId: tripId,
  seatNumber: { $in: seatNumbers },
  status: "held",
  holdId: holdId
}
update: {
  status: "booked",
  holdId: null,
  bookingId: bookingId,
  holdExpiresAt: null,
  updatedAt: now
}
```

The worker must verify that `modifiedCount === seatNumbers.length`. If some seats are already `booked` with this `bookingId` because of a crash after an earlier conversion, verify with:

```text
filter: {
  tripId: tripId,
  seatNumber: { $in: seatNumbers },
  status: "booked",
  bookingId: bookingId
}
```

If all requested seats are already booked by this booking, continue. Otherwise, run the approved rollback.

### 2.4 Ownership boundary

No seat belonging to another hold or booking can be modified.

- Held release matches `tripId + status: "held" + holdId`.
- Booked release matches `tripId + status: "booked" + bookingId`.
- Confirmation matches `tripId + seatNumber + status: "held" + holdId`.
- `available` seats have no owner and are only matched by hold creation from `available`.
- A different `holdId` or `bookingId` never matches.
- A different trip never matches.

---

## 3. Lease ownership rules

### 3.1 Token definitions

| Token | Stored in | Purpose |
| --- | --- | --- |
| `T_c` | `bookings.confirmationClaimToken`, `holds.confirmationClaimToken`, `payments.confirmationClaimToken` | One confirmation attempt across booking, hold, and payment |
| `T_n` | `paymentNotifications.claimToken` | Notification processing claim |
| `T_e` | `bookings.emailClaimToken` | Email attempt claim |
| `T_old` | Any of the above | Token currently stored on a document when an expired claim is reclaimed |

`T_lazy` is a new token generated by a lazy-expiry worker when reclaiming an expired booking confirmation lease.

### 3.2 Active lease rule

A worker may mutate a leased document only when both are true:

```text
confirmationClaimToken / claimToken matches the worker's token
lease expiry is in the future
```

Examples:

```text
{ ... , confirmationClaimToken: T_c, confirmationLeaseExpiresAt: { $gt: now } }
{ ... , claimToken: T_n, leaseExpiresAt: { $gt: now } }
```

### 3.3 Reclaim rule

Expiry invalidates the old worker for mutating work. Reclaim requires **matching old token plus expired lease**:

```text
filter: {
  _id: id,
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_new,
  confirmationLeaseExpiresAt: now + 5m,
  updatedAt: now
}
```

For notifications, use `claimToken` and `leaseExpiresAt`. For email, use `emailClaimToken` and `emailLeaseExpiresAt`.

A stale worker with `T_old` cannot overwrite a newer token `T_new` because its filter no longer matches. A worker that finds an active lease held by another token must abort or defer; it must not reclaim.

### 3.4 Confirmation retention rule

After `bookings.bookingStatus` becomes `confirmed`, the confirmation token and lease are **retained** while post-booking side effects complete. They are cleared only during final cleanup:

```text
confirmationPhase: "completed"
confirmationClaimToken: null
confirmationLeaseExpiresAt: null
```

The same final cleanup clears the corresponding confirmation fields on the confirmed `holds` and succeeded `payments` documents.

---

## 4. SSLCommerz sandbox validation and confirmation flow (success callback + IPN fallback)

### 4.1 Trust boundary

- Only the backend creates SSLCommerz sessions.
- The browser redirects to the SSLCommerz-hosted page; the app never collects card data.
- Amounts are stored as BDT integer minor units (poisha); `124000` poisha is sent to the gateway as the two-decimal string `"1240.00"` using exact integer conversion, with no floating-point arithmetic.
- Browser fail/cancel return URLs are display-only. They never confirm a booking.
- A booking may be confirmed only after the backend validates the payment with the SSLCommerz sandbox Order Validation API and the validated `tran_id`, amount, currency (`BDT`), and booking reference match the pending payment/booking.
- The validation-and-confirmation flow may be triggered by the backend `/api/v1/payments/success` callback or by `/api/v1/payments/ipn` (fallback). Both must use the same idempotent service. Callback/redirect payload data alone must never confirm a booking.
- Preserve existing idempotency and concurrency protection: simultaneous `/success` and `/ipn` callbacks must not confirm the same booking or allocate seats twice. Keep the existing processing lease and conditional updates.

### 4.2 Checkout prerequisite

Before creating a checkout session:

```text
filter: {
  _id: bookingId,
  userId: userId,
  bookingStatus: "pending_payment",
  holdId: holdId
}
update: {
  checkedOutAt: now,
  updatedAt: now
}
```

The hold must still be active and unexpired:

```text
{
  _id: holdId,
  status: "active",
  expiresAt: { $gt: now }
}
```

Lazy expiry runs first. If the hold is expired, refuse with `HOLD_EXPIRED`.

The payment document stores our generated unique `tranId`, the returned `sessionKey`, `amountMinor = bookings.totalFareMinor`, `provider: "sslcommerz"`, `environment: "sandbox"`, and `currency: "BDT"`. The gateway amount string is derived from `amountMinor` by integer division and remainder with a zero-padded two-digit fraction. Client-supplied amounts are never accepted.

### 4.3 IPN receive and deduplication

SSLCommerz sends a form-encoded POST. Require `tran_id`, `val_id`, and `status`; otherwise return `400 VALIDATION_ERROR` and make no state change.

Read the notification idempotency record:

```text
filter: { validationId: val_id }
```

| Existing record state | Action |
| --- | --- |
| `processed` or `ignored_late_success` | Return `200`; no repeated side effects |
| `processing` with `leaseExpiresAt > now` | Return `200`; active worker still owns it |
| `processing` with `leaseExpiresAt <= now` | Reclaim with matching old token, then continue |
| No record | Continue to Order Validation API |

Expired notification reclaim:

```text
filter: {
  validationId: val_id,
  status: "processing",
  claimToken: T_old,
  leaseExpiresAt: { $lte: now }
}
update: {
  claimToken: T_n,
  claimedAt: now,
  leaseExpiresAt: now + 5m,
  attempts: attempts + 1
}
```

### 4.4 Order Validation API call

Call the SSLCommerz sandbox Order Validation API with `val_id`, store ID, store password, and `format=json`.

Accept only validation `status` of `VALID` or `VALIDATED`. Then verify:

- validated `tran_id` matches `payments.tranId`;
- validated amount, parsed from the two-decimal gateway string into integer poisha, equals `payments.amountMinor` and `bookings.totalFareMinor`;
- validated currency is `BDT`;
- any booking correlation value such as `value_a` matches `payments.bookingId`.

The amount parser must require exactly two fractional digits and rebuild the poisha integer from the whole and fractional parts using integer arithmetic only.

On mismatch, return `400 PAYMENT_NOT_VALIDATED` and make no confirmation state change.

### 4.5 Notification insert

Only after successful Order Validation, insert:

```text
{
  validationId: val_id,
  tranId: tran_id,
  bookingId: bookingId,
  holdId: holdId,
  rawStatus: validatedStatus,
  status: "processing",
  amountMinor: validatedAmountMinor,
  claimToken: T_n,
  claimedAt: now,
  leaseExpiresAt: now + 5m,
  attempts: 1,
  lastError: null,
  completedAt: null,
  receivedAt: now
}
```

A duplicate-key result on `validationId` means another delivery already recorded it. Return `200` without repeating work.

### 4.6 Run lazy expiry before confirmation

Run the full lazy-expiry sequence in section 7 before deciding whether confirmation may proceed.

- If lazy expiry aborts because a confirmation lease is active, the IPN worker may continue only if it already owns that active lease; otherwise it must abort as specified in section 4.7.
- If lazy expiry terminalizes the booking and hold and releases seats, this is a late validated success. Go to section 8.
- If the hold is `active` and the booking is still eligible, continue to section 4.7.

### 4.7 Acquire confirmation ownership

#### Booking is `pending_payment`

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "pending_payment"
}
update: {
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_c,
  confirmationStartedAt: now,
  confirmationLeaseExpiresAt: now + 5m,
  confirmationAttempts: confirmationAttempts + 1,
  updatedAt: now
}
```

#### Booking is `confirming` with an expired lease

Reclaim:

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m,
  confirmationStartedAt: now,
  confirmationAttempts: confirmationAttempts + 1,
  updatedAt: now
}
```

#### Booking is `confirming` with an active lease

If `confirmationLeaseExpiresAt > now` and the token belongs to this worker, continue. If it belongs to another worker, abort IPN side effects and return `200`. The active worker owns confirmation.

#### Booking is already `confirmed`

This is the crash-continuation path when an earlier worker confirmed the booking before completing payment, email, or cleanup. If the active lease belongs to this worker, continue side-effect verification. If the lease is expired, reclaim it first:

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirmed",
  confirmationPhase: { $in: ["post_booking", "completed"] },
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m,
  confirmationAttempts: confirmationAttempts + 1,
  updatedAt: now
}
```

If an active lease belongs to another worker, abort and return `200`. Do not repeat seat conversion; verify that the seats are already `booked` with this `bookingId`, then continue with hold/payment idempotency, email handling, and final cleanup.

If `confirmationPhase` is already `completed` and both confirmation token and lease are null, final cleanup has already finished. A duplicate IPN must not reacquire ownership; verify authoritative state and go directly to notification finalization in section 4.11.

#### Protect the hold

Unprotected active hold:

```text
filter: {
  _id: holdId,
  status: "active",
  expiresAt: { $gt: now },
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
update: {
  confirmationStartedAt: now,
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m
}
```

Active hold with expired lease:

```text
filter: {
  _id: holdId,
  status: "active",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationStartedAt: now,
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m
}
```

If the hold is `expired`, `released`, or `confirmed`, do not start a new conversion. Treat already-converted seats as a crash continuation or handle late success as in section 8.

#### Protect the payment

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  tranId: tran_id,
  status: "pending",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
update: {
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m,
  updatedAt: now
}
```

Pending payment with expired lease uses the matching-old-token reclaim pattern. Already-`succeeded` or `succeeded_unfulfilled` payments are not reclaimed for confirmation.

### 4.8 Confirm side effects

All updates below require active `T_c` ownership.

#### Step 1 — convert seats

Use the held-to-booked update in section 2.3. Seat conversion checks only the current seat state, `seatNumber`, and `holdId`; it does not check a seat token. Higher-level authority was already checked on booking, hold, and payment.

#### Step 2 — confirm booking

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  bookingStatus: "confirmed",
  confirmationPhase: "post_booking",
  paymentStatus: "succeeded",
  bookingReference: generatedUniqueReference,
  totalPaidMinor: validatedAmountMinor,
  confirmedAt: now,
  updatedAt: now
}
```

If `bookingReference` collides, generate a new reference and retry. The approved unique reference index is the final guard.

#### Step 3 — confirm hold

```text
filter: {
  _id: holdId,
  status: "active",
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  status: "confirmed"
}
```

If the hold is already `confirmed`, continue.

#### Step 4 — mark payment succeeded

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  tranId: tran_id,
  status: "pending",
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  status: "succeeded",
  validationId: val_id,
  bankTranId: bank_tran_id_or_null,
  updatedAt: now
}
```

If the payment is already `succeeded` with the same `validationId`, continue without rewriting it.

### 4.9 Best-effort email

Email is attempted only after the booking is `confirmed`. It is not a queue and is not exactly-once. The documented retry bound is `EMAIL_MAX_ATTEMPTS = 3`; the claim lease is `EMAIL_LEASE_MS = 60000` ms (60 seconds).

#### Claim email ownership

```text
filter: {
  _id: bookingId,
  bookingStatus: "confirmed",
  emailStatus: { $in: ["not_sent", "failed"] },
  emailClaimToken: null,
  emailLeaseExpiresAt: null,
  emailAttemptCount: { $lt: EMAIL_MAX_ATTEMPTS }
}
update: {
  emailStatus: "sending",
  emailClaimToken: T_e,
  emailClaimedAt: now,
  emailLeaseExpiresAt: now + EMAIL_LEASE_MS,
  emailAttemptCount: emailAttemptCount + 1,
  updatedAt: now
}
```

Expired email claim reclaim:

```text
filter: {
  _id: bookingId,
  bookingStatus: "confirmed",
  emailStatus: "sending",
  emailClaimToken: T_e_old,
  emailLeaseExpiresAt: { $lte: now },
  emailAttemptCount: { $lt: EMAIL_MAX_ATTEMPTS }
}
update: {
  emailClaimToken: T_e,
  emailClaimedAt: now,
  emailLeaseExpiresAt: now + EMAIL_LEASE_MS,
  emailAttemptCount: emailAttemptCount + 1,
  updatedAt: now
}
```

An active email lease held by another token blocks the retry.

#### Finalize email result

Success:

```text
filter: {
  _id: bookingId,
  bookingStatus: "confirmed",
  emailStatus: "sending",
  emailClaimToken: T_e,
  emailLeaseExpiresAt: { $gt: now }
}
update: {
  emailStatus: "sent",
  emailProviderMessageId: providerMessageId,
  emailSentAt: now,
  emailLastError: null,
  emailClaimToken: null,
  emailLeaseExpiresAt: null,
  updatedAt: now
}
```

Failure:

```text
filter: {
  _id: bookingId,
  bookingStatus: "confirmed",
  emailStatus: "sending",
  emailClaimToken: T_e,
  emailLeaseExpiresAt: { $gt: now }
}
update: {
  emailStatus: "failed",
  emailProviderMessageId: providerMessageIdOrNull,
  emailLastError: sanitizedError,
  emailClaimToken: null,
  emailLeaseExpiresAt: null,
  updatedAt: now
}
```

`EMAIL_MAX_ATTEMPTS = 3` and `EMAIL_LEASE_MS = 60000` ms (60 seconds) are the documented server-configured values used by the filters above. There is no unbounded `emailAttempts` array. See section 11 for the accepted limitations.

### 4.10 Post-booking cleanup

After the email attempt is recorded as `sent`, `failed`, or out of retries, clear confirmation ownership. If a lease expired during cleanup, reclaim with the matching old token and expired lease first, then use the new active lease.

Reclaim booking cleanup if needed:

```text
filter: {
  _id: bookingId,
  bookingStatus: "confirmed",
  confirmationPhase: { $in: ["post_booking", "completed"] },
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m,
  confirmationAttempts: confirmationAttempts + 1,
  updatedAt: now
}
```

Clear booking ownership:

```text
filter: {
  _id: bookingId,
  bookingStatus: "confirmed",
  confirmationPhase: { $in: ["post_booking", "completed"] },
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  confirmationPhase: "completed",
  confirmationCompletedAt: now,
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

Clear confirmed hold ownership:

```text
filter: {
  _id: holdId,
  status: "confirmed",
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

Clear succeeded payment ownership:

```text
filter: {
  _id: paymentId,
  status: "succeeded",
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

Confirmation token and lease are retained before this cleanup, as approved.

### 4.11 Finalize notification

Finalize only with active notification ownership.

```text
filter: {
  _id: notificationId,
  validationId: val_id,
  status: "processing",
  claimToken: T_n,
  leaseExpiresAt: { $gt: now }
}
update: {
  status: "processed",
  completedAt: now,
  lastError: null
}
```

If finalization is attempted after the notification lease expired, reclaim with matching `T_old` plus expired `leaseExpiresAt`, re-read authoritative booking/payment state, and only then finalize. A stale worker cannot finalize a newer claim.

Return `200 { "received": true }`.

---

## 5. Failure and cancel IPNs

Failure/cancel IPNs are compensating cleanup triggers only. They never confirm a booking and never produce a ticket.

### 5.1 Terminalize the booking

For `pending_payment`:

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "pending_payment"
}
update: {
  bookingStatus: "failed" | "cancelled" | "expired",
  paymentStatus: "failed" | "cancelled" | "expired",
  confirmationPhase: "idle",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

For `confirming`, first reclaim only if the lease is expired:

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_rollback,
  confirmationLeaseExpiresAt: now + 5m,
  confirmationAttempts: confirmationAttempts + 1,
  updatedAt: now
}
```

Then terminalize using the new active token:

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_rollback,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  bookingStatus: "failed" | "expired",
  paymentStatus: "failed" | "expired",
  confirmationPhase: "idle",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

If the booking lease is still active, abort cleanup and retry later. If the booking is already `confirmed`, abort rollback; never release booked seats.

#### Payment state on failure/cancel

After the booking is terminal, move a pending payment to `terminalPaymentStatus`, which is the same value chosen for the booking: `failed`, `cancelled`, or `expired`. For a reclaimed `confirming` rollback, use `failed` or `expired`. An already-terminal payment is a successful no-op unless a later validated success is reconciled as the exception described in section 8.

Unleased pending payment:

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  status: "pending",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
update: {
  status: terminalPaymentStatus,
  updatedAt: now
}
```

Leased pending payment with expired lease — reclaim first:

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  status: "pending",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_rollback,
  confirmationLeaseExpiresAt: now + 5m,
  updatedAt: now
}
```

Then terminalize under the new active lease:

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  status: "pending",
  confirmationClaimToken: T_rollback,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  status: terminalPaymentStatus,
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

If an active payment lease belongs to another worker, abort cleanup and retry later. Lazy hold expiry itself does not write `payments`; this payment update belongs to failure/cancel IPN handling.

### 5.2 Terminalize the hold

Unprotected active hold:

```text
filter: {
  _id: holdId,
  status: "active",
  confirmationClaimToken: null
}
update: {
  status: "released",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

Protected hold with expired lease:

```text
filter: {
  _id: holdId,
  status: "active",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  status: "released",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

If the hold is already `released` or `expired`, continue seat cleanup without a hold write.

### 5.3 Release seats — held first, booked second

Step 1:

```text
filter: {
  tripId: tripId,
  status: "held",
  holdId: holdId
}
update: {
  status: "available",
  holdId: null,
  bookingId: null,
  holdExpiresAt: null,
  updatedAt: now
}
```

Step 2:

```text
filter: {
  tripId: tripId,
  status: "booked",
  bookingId: bookingId
}
update: {
  status: "available",
  bookingId: null,
  holdId: null,
  holdExpiresAt: null,
  updatedAt: now
}
```

Both updates are idempotent.

### 5.4 Why held-first, booked-second is safe

Confirmation can only move a seat from `held` under `holdId` to `booked` with `bookingId`. Rollback must therefore clear the source state before the destination state.

- **Rollback wins the held-seat update first.** The seat becomes `available`. A later confirmation update requires `status: "held"` with this `holdId`, so it cannot convert the seat. Step 2 finds no booked seat for this booking.
- **Confirmation wins the held-to-booked update first.** The seat becomes `booked` with this `bookingId`. Step 1 no longer matches `held`, but Step 2 matches `booked + bookingId` and releases it.

In both race outcomes, no booked seat belonging to a failed booking remains.

Fail/cancel return URLs only redirect and never confirm a booking. The `/api/v1/payments/success` callback may trigger server-side Order Validation + confirmation, but only the validated Order Validation API result may confirm payment/booking. After `/success` processing, redirect according to the actual backend result (never show a successful payment state when validation fails or the payment remains pending). The frontend must fetch authoritative booking status from the backend.

---

## 6. Rollback after partial hold creation

If seat holding fails before the `holds` and `bookings` documents are inserted, release only seats with the new `holdId`:

```text
filter: {
  tripId: tripId,
  status: "held",
  holdId: holdId
}
update: {
  status: "available",
  holdId: null,
  bookingId: null,
  holdExpiresAt: null,
  updatedAt: now
}
```

If the hold and booking documents already exist, use the full terminalize-booking, terminalize-hold, held-first, booked-second sequence in section 5.

---

## 7. Lazy hold expiry

### 7.1 Candidate scan

Lazy expiry runs at the start of availability, hold creation, checkout creation, and IPN processing. There is no cron job or background worker.

Candidate query:

```text
{
  status: { $in: ["active", "expired", "released"] },
  $or: [
    { expiresAt: { $lte: now } },
    { status: { $in: ["expired", "released"] } },
    {
      confirmationClaimToken: { $ne: null },
      confirmationLeaseExpiresAt: { $lte: now }
    }
  ]
}
```

Confirmed holds are not candidates for this path.

Approved order:

```text
1. Terminalize the linked booking
2. Terminalize the hold
3. Release held seats by holdId
4. Release booked seats by bookingId
```

### 7.2 Step 1 — booking prerequisite

An already-terminal booking counts as successfully terminalized. A confirmed booking aborts cleanup.

| Booking state | Required action |
| --- | --- |
| `pending_payment` | Conditionally transition to `expired`; if success, continue; if fail, abort and re-evaluate |
| `confirming` with active lease | Abort expiry and retry later |
| `confirming` with expired lease | Reclaim token atomically, then transition to `expired`; if either fails, abort and re-evaluate |
| `failed`, `cancelled`, `expired` | Already terminal; continue cleanup |
| `confirmed` | Abort; never expire hold; never release booked seats |

#### `pending_payment`

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "pending_payment"
}
update: {
  bookingStatus: "expired",
  confirmationPhase: "idle",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

#### `confirming` with expired lease — reclaim

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  confirmationClaimToken: T_lazy,
  confirmationLeaseExpiresAt: now + 5m,
  confirmationStartedAt: now,
  confirmationAttempts: confirmationAttempts + 1,
  updatedAt: now
}
```

#### `confirming` with expired lease — terminalize

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: "confirming",
  confirmationPhase: "confirming",
  confirmationClaimToken: T_lazy,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  bookingStatus: "expired",
  confirmationPhase: "idle",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

If either update fails, abort and re-evaluate on the next call.

### 7.3 Step 2 — hold state handling

Only after the booking prerequisite succeeds.

| Hold state | Meaning | Action |
| --- | --- | --- |
| `active` and eligible for expiry | Terminalization not yet done | Conditionally transition to `expired`; continue only if update succeeds |
| `active` with valid confirmation lease | Confirmation still protected | Abort and retry later |
| `active` with mismatched ownership or expiry conditions | Another worker changed state | Abort and re-evaluate |
| `expired` | Terminalization already completed | Continue seat cleanup; no hold write |
| `released` | Terminalization already completed | Continue seat cleanup; no hold write |
| `confirmed` | Ticket already exists | Abort; never release booked seats |

Unprotected expired hold:

```text
filter: {
  _id: holdId,
  status: "active",
  expiresAt: { $lte: now },
  confirmationClaimToken: null
}
update: {
  status: "expired",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

Protected hold with expired confirmation lease:

```text
filter: {
  _id: holdId,
  status: "active",
  confirmationClaimToken: T_old,
  confirmationLeaseExpiresAt: { $lte: now }
}
update: {
  status: "expired",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

If neither conditional update matches, abort and re-evaluate. A hold with `confirmationLeaseExpiresAt > now` must not be expired by lazy cleanup.

### 7.4 Steps 3 and 4 — seat cleanup

Only after the booking is terminal and the hold is `expired` or `released`.

Held seats first:

```text
filter: {
  tripId: tripId,
  status: "held",
  holdId: holdId
}
update: {
  status: "available",
  holdId: null,
  bookingId: null,
  holdExpiresAt: null,
  updatedAt: now
}
```

Booked seats second:

```text
filter: {
  tripId: tripId,
  status: "booked",
  bookingId: bookingId
}
update: {
  status: "available",
  bookingId: null,
  holdId: null,
  holdExpiresAt: null,
  updatedAt: now
}
```

Both updates are idempotent. No seat belonging to another hold or booking is matched.

### 7.5 Crash-recovery rules

| Stop point | Next worker behaviour |
| --- | --- |
| After booking terminalization, before hold terminalization | Booking is already terminal; treat as success; terminalize hold if `active`; release seats held-first, booked-second |
| After hold terminalization, before held-seat release | Hold is `expired` or `released`; skip hold write; release held seats, then booked seats |
| After held-seat release, before booked-seat release | Held release no-ops; booked release completes cleanup |
| After both seat releases | All updates no-op; cleanup complete |
| Booking `confirming` with active lease | Abort and retry later |
| Booking reclaim succeeds but terminalization crashes | Next worker sees active `T_lazy`; abort until that lease expires |
| Hold update fails due to race | Abort and re-evaluate on next call |
| Booking already `failed`, `cancelled`, or `expired` | Treat as terminalized; continue |
| Booking `confirmed` | Abort; hold and booked seats untouched |
| Hold `expired` or `released` | Treat as terminalized; continue seat cleanup |
| Hold `confirmed` | Abort; never release booked seats |

Because expired and released holds remain in the candidate scan, a crash after hold terminalization does not strand seats.

---

## 8. Late validated success

A validated success that arrives after booking/hold terminalization is recorded as an exception. This includes hold expiry and prior failure/cancel cleanup. There is no refund workflow and no cancellation collection.

1. Lazy expiry terminalizes the booking/hold and releases seats.
2. Do not convert seats and do not set booking `confirmed`.
3. Acquire payment ownership for the exception. Unleased pending payment:

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  tranId: tran_id,
  status: "pending",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
update: {
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m,
  updatedAt: now
}
```

Pending payment with an expired lease uses the matching-old-token reclaim pattern. If an active lease belongs to another worker, abort and let that worker finish. If a failure/cancel IPN already moved the payment to `failed`, `cancelled`, or `expired`, a later validated success reconciles it as an exception by acquiring ownership with this filter:

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  tranId: tran_id,
  status: { $in: ["failed", "cancelled", "expired"] },
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
update: {
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: now + 5m,
  updatedAt: now
}
```

If the payment is already `succeeded_unfulfilled`, continue without a payment write. A succeeded payment is still never reverted to `pending`; this one-way exception write only records validated success after terminal failure.

4. Set payment exception state under active ownership:

```text
filter: {
  _id: paymentId,
  bookingId: bookingId,
  tranId: tran_id,
  status: { $in: ["pending", "failed", "cancelled", "expired"] },
  confirmationClaimToken: T_c,
  confirmationLeaseExpiresAt: { $gt: now }
}
update: {
  status: "succeeded_unfulfilled",
  validationId: val_id,
  bankTranId: bank_tran_id_or_null,
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  updatedAt: now
}
```

5. Flag the terminal booking without changing it back to a saleable or confirmed state:

```text
filter: {
  _id: bookingId,
  holdId: holdId,
  bookingStatus: { $in: ["failed", "cancelled", "expired"] }
}
update: {
  exceptionFlag: true,
  paymentStatus: "succeeded_unfulfilled",
  updatedAt: now
}
```

6. Finalize the notification as `ignored_late_success` with active notification ownership:

```text
filter: {
  _id: notificationId,
  validationId: val_id,
  status: "processing",
  claimToken: T_n,
  leaseExpiresAt: { $gt: now }
}
update: {
  status: "ignored_late_success",
  completedAt: now,
  lastError: null
}
```

7. Send no confirmation email.

If the booking is already `confirmed`, this is not a late-success exception; the already-confirmed continuation in section 4.7 applies.

---

## 9. State transition summary

```text
Seats:
available → held → booked
held → available
booked → available only via terminal cleanup

Hold:
active → confirmed | expired | released
expired/released → cleanup continues after crash
confirmed → no lazy cleanup

Booking:
pending_payment → confirming → confirmed
pending_payment → failed | cancelled | expired
confirming → failed | expired
confirmed → completed phase, no seat release

Booking phase:
idle → confirming → post_booking → completed

Payment:
pending → succeeded | failed | cancelled | expired | succeeded_unfulfilled
failed | cancelled | expired → succeeded_unfulfilled only for validated late success
succeeded never reverts

Notification:
processing → processed | ignored_late_success

Email:
not_sent → sending → sent | failed
failed → sending only within bounded retries
```

---

## 10. No-transaction limitations

Accepted limitations of the no-transaction design:

- A crash can leave partial progress across `tripSeats`, `holds`, `bookings`, `payments`, and `paymentNotifications`.
- There is no single atomic rollback across those collections. Compensation is a sequence of idempotent conditional updates.
- Duplicate IPN deliveries are possible; `validationId` uniqueness prevents duplicate side effects.
- Duplicate or missed confirmation emails are possible in crash scenarios.
- A notification claim can expire while its worker is paused; reclaim requires the matching old token plus expired lease.
- A confirmed booking is not rolled back because email delivery failed.
- Admin exceptions are an operational view of `exceptionFlag`; the app performs no refund.

These limitations are accepted for this Atlas M0 educational MVP.

---

## 11. Best-effort email limitations

- Email delivery is best-effort with bounded retries using scalar counters on `bookings`.
- No durable queue, worker, or cron exists.
- A crash before the email result is written can cause a duplicate email after reclaim.
- A crash after the provider accepts the email but before the result is written can be recorded as failed even if the message was delivered.
- A crash after recording `sent` prevents retry under normal conditions, but no exactly-once guarantee is claimed.
- Exceeding the configured retry bound leaves `emailStatus: "failed"` and the booking remains confirmed.
- No unbounded `emailAttempts` array exists.
- The approved design fixes the bounded retry policy as `EMAIL_MAX_ATTEMPTS = 3` and `EMAIL_LEASE_MS = 60000` ms (60 seconds). The filters above use these named values.

---

## 12. Consistency note

All rules in this document preserve the approved decisions: SSLCommerz sandbox only, fixed fare per train, `totalFareMinor = fare.amountMinor × seatNumbers.length` in integer poisha, exact integer-based gateway conversion, trip endpoint station references instead of `routeId`, confirmed counts derived from `tripSeats`, no TTL index, no `cleanupAfter`, no seat-level confirmation token, no Stripe fields, P-03 and P-05 deferred, held-first/booked-second cleanup, booking-first lazy expiry, and token/lease ownership with matching-old-token reclaim.
