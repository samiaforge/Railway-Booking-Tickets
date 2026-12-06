# REST API Documentation â€” Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 2.0 â€” SSLCommerz and public-search update |
| Date | 28 November 2026 |
| Status | Authoritative API contract |
| Base URL | `https://<backend-vercel-domain>/api` |
| Auth | Better Auth session cookie for `/api/auth/*`; JWT Bearer token for protected custom endpoints |
| Currency | BDT only |
| Time zone | `Asia/Dhaka` for display; UTC for storage |

---

## 1. General conventions

### 1.1 Request and response format

- Custom endpoints accept and return JSON except SSLCommerz IPN, which receives form-encoded POST data from the gateway.
- Success responses use HTTP `2xx`.
- Errors use HTTP `4xx`/`5xx` with this body shape:

```json
{
  "error": {
    "code": "SEAT_TAKEN",
    "message": "Seat 12 is no longer available."
  }
}
```

### 1.2 Authentication header

Protected custom endpoints require:

```text
Authorization: Bearer <better-auth-jwt>
```

The token is obtained from Better Auth's `/api/auth/token` endpoint after login. Public GET endpoints do not require it.

### 1.3 Role shorthand

| Role | Meaning |
| --- | --- |
| Public | No token required. |
| P | Passenger |
| O | Operator |
| A | Admin |

### 1.4 Status codes

| Code | Meaning |
| --- | --- |
| 200 | Success |
| 201 | Created |
| 400 | Validation or business-rule failure |
| 401 | Missing/invalid token on protected endpoint |
| 403 | Valid token, insufficient role |
| 404 | Resource not found or hidden for ownership |
| 409 | Conflict such as duplicate code or unavailable seat |
| 502 | External gateway failure |
| 503 | Database/service unavailable |

---

## 2. Better Auth endpoints

Better Auth owns all routes under `/api/auth/*`. The app does not reimplement them.

| Endpoint | Purpose | Access |
| --- | --- | --- |
| `POST /api/auth/sign-up/email` | Register with email/password; role forced to `passenger`. | Public |
| `POST /api/auth/sign-in/email` | Log in; sets Better Auth session cookie. | Public |
| `POST /api/auth/sign-out` | End session. | Logged in |
| `GET /api/auth/get-session` | Read current session. | Logged in |
| `GET /api/auth/token` | Issue JWT for protected API calls. | Logged in |
| `GET /api/auth/jwks` | Public keys for JWT verification. | Public |
| `GET /api/auth/ok` | Health check. | Public |
| `GET /api/auth/admin/list-users` | List users. | A |
| `POST /api/auth/admin/create-user` | Create a user with a role. | A |
| `POST /api/auth/admin/set-role` | Change a user's role. | A |
| `POST /api/auth/admin/update-user` | Update user details. | A |

Notes:

- Public sign-up input containing `role` is ignored.
- Only Admin role can call admin endpoints.
- The first Admin is created through the Better Auth CLI/admin process.

---

## 3. Health

| Method | Path | Access | Response |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | `{ "status": "ok", "service": "railway-api" }` |

---

## 4. Stations

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/stations` | Public | List stations for public search dropdowns. |
| POST | `/api/stations` | A | Create station. |
| PUT | `/api/stations/:id` | A | Edit station. |

### POST `/api/stations`

Request:

```json
{
  "code": "DKA",
  "name": "Dhaka Demo",
  "city": "Dhaka"
}
```

Response `201`:

```json
{
  "id": "station-id",
  "code": "DKA",
  "name": "Dhaka Demo",
  "city": "Dhaka"
}
```

Errors: `VALIDATION_ERROR`, `DUPLICATE_STATION`.

---

## 5. Routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/routes` | P/O/A | List routes. |
| POST | `/api/routes` | A | Create route with ordered stops. |
| PUT | `/api/routes/:id` | A | Edit route. |

### POST `/api/routes`

Request:

```json
{
  "name": "Dhakaâ€“Chattogram Demo Line",
  "stops": [
    { "stationId": "station-1", "order": 1 },
    { "stationId": "station-2", "order": 2 }
  ]
}
```

Validation: at least two distinct stations, unique increasing order.

Errors: `VALIDATION_ERROR`, `DUPLICATE_ROUTE`.

---

## 6. Trains, schedules, and trips

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/trains` | P/O/A | List trains with fixed fare. |
| POST | `/api/trains` | O/A | Create train with `number`, `name`, `routeId`, `fareBdt`. |
| PUT | `/api/trains/:id` | O/A | Edit train, including fixed fare. |
| POST | `/api/schedules` | O/A | Create BD-time schedule for a train. |
| PUT | `/api/schedules/:id` | O/A | Edit schedule. |
| POST | `/api/trips/generate` | O/A | Generate trips for a date range. |
| GET | `/api/trips/:id` | Public | Trip details including fare snapshot and station order. |

### POST `/api/trains`

Request:

```json
{
  "number": "701",
  "name": "Suborno Demo Express",
  "routeId": "route-id",
  "fareBdt": 620,
  "description": "Fictional service"
}
```

Rules:

- `fareBdt` is a positive integer in whole BDT.
- Fare is fixed per train. No route, distance, date, or passenger-type fare is accepted.
- Train edits do not rewrite existing trip snapshots.

Errors: `VALIDATION_ERROR`, `DUPLICATE_TRAIN`, `ROUTE_NOT_FOUND`.

### POST `/api/trips/generate`

Request:

```json
{
  "scheduleId": "schedule-id",
  "startDate": "2026-12-01",
  "endDate": "2026-12-14"
}
```

Response `201`:

```json
{
  "createdTrips": 14,
  "seatsCreated": 1400,
  "fareBdtPerTrip": 620
}
```

Validation:

- `startDate` must not be after `endDate`.
- Only dates matching weekday rules are generated.
- Every generated trip copies the train's current `fareBdt` and gets exactly 100 seats.
- No capacity value is accepted.

Errors: `VALIDATION_ERROR`, `SCHEDULE_NOT_FOUND`, `SEED_FAILED`.

---

## 7. Public search and availability

### GET `/api/search`

Access: Public

Query parameters:

| Name | Example | Required |
| --- | --- | --- |
| `from` | `DKA` | Yes |
| `to` | `CTG` | Yes |
| `date` | `2026-12-05` | Yes |

Response `200`:

```json
{
  "results": [
    {
      "tripId": "trip-id",
      "trainNumber": "701",
      "trainName": "Suborno Demo Express",
      "departure": "16:30",
      "arrival": "21:10",
      "arrivalDayOffset": 0,
      "fareBdt": 620,
      "availableSeats": 87
    }
  ]
}
```

All displayed times are in BD time. Errors: `SAME_STATION`, `UNKNOWN_STATION`, `INVALID_DATE`.

### GET `/api/trips/:tripId/seats`

Access: Public

Response `200`:

```json
{
  "tripId": "trip-id",
  "totalSeats": 100,
  "seats": [
    { "seatNumber": 1, "status": "available" },
    { "seatNumber": 2, "status": "held" },
    { "seatNumber": 3, "status": "booked" }
  ]
}
```

Rules:

- Always returns exactly 100 entries.
- Lazy expiry runs before the response.
- The endpoint is read-only.

Errors: `TRIP_NOT_FOUND`.

---

## 8. Holds and bookings

### POST `/api/v1/bookings/hold`

Access: P

Request:

```json
{
  "tripId": "trip-id",
  "seatNumbers": [12, 13],
  "contactEmail": "sadia@example.test",
  "contactPhone": "+8801700000000",
  "passengers": [
    {
      "seatNumber": 12,
      "name": "Sadia Demo",
      "age": 28,
      "gender": "female",
      "idType": "nid",
      "idLast4": "1234"
    },
    {
      "seatNumber": 13,
      "name": "Rafi Demo",
      "age": 31,
      "gender": "male",
      "idType": null,
      "idLast4": null
    }
  ]
}
```

Response `201`:

```json
{
  "bookingId": "booking-id",
  "holdId": "hold-id",
  "seatNumbers": [12, 13],
  "fareBdt": 620,
  "bookingStatus": "pending_payment",
  "paymentStatus": "pending",
  "expiresAt": "2026-11-28T11:10:00.000Z"
}
```

Rules:

- One passenger is required per selected seat; each `passengers[].seatNumber` must match the selected `seatNumbers` exactly (same set, no duplicates, no extras).
- Each passenger requires `name`, `age` (integer, 1-120), and `gender` (`female` | `male` | `other`). `idType` (`nid` | `birth_registration`) and `idLast4` (last 4 digits only) are optional.
- Contact email/phone are booking-level fields (used for confirmation/notifications).
- The logged-in account is the buyer and may differ from passengers.
- Seat numbers are sorted by backend.
- All requested seats are held or none are held.
- Lazy expiry runs first.
- The owner comes from the JWT, not the request body.
- Anonymous request returns `401`.

Errors: `UNAUTHORIZED`, `TRIP_NOT_FOUND`, `INVALID_SEATS`, `SEAT_TAKEN`, `PARTIAL_SEATS`, `HOLD_EXPIRED`, `VALIDATION_ERROR`.

### GET `/api/v1/bookings`

Access: P/O/A

| User | Behaviour |
| --- | --- |
| P | Only own bookings, newest first, with reference, train details, passengers (one per seat), seats, total paid, and status. |
| O/A | All bookings; optional `?tripId=` filter. Read-only. |

### GET `/api/v1/bookings/:reference`

Access: P/O/A

- Passenger can open only their own booking.
- Operator/Admin can open any booking read-only.
- Another passenger receives `404 NOT_FOUND`.

Response for confirmed booking:

```json
{
  "bookingReference": "RWL7K2",
  "bookingStatus": "confirmed",
  "paymentStatus": "succeeded",
  "trainNumber": "701",
  "trainName": "Suborno Demo Express",
  "journeyDate": "2026-12-05",
  "origin": "DKA",
  "destination": "CTG",
  "contactEmail": "sadia@example.test",
  "contactPhone": "+8801700000000",
  "passengers": [
    { "seatNumber": 12, "name": "Sadia Demo", "age": 28, "gender": "female", "idType": "nid", "idLast4": "1234" },
    { "seatNumber": 13, "name": "Rafi Demo", "age": 31, "gender": "male", "idType": null, "idLast4": null }
  ],
  "seatNumbers": [12, 13],
  "fareBdt": 620,
  "totalPaidBdt": 620,
  "emailStatus": "sent"
}
```

No cancellation or amendment fields are returned.

---

## 9. SSLCommerz payments

All payment calls use the **sandbox** environment. Live store credentials are forbidden.

### POST `/api/v1/payments/checkout-session`

Access: P

Request:

```json
{
  "bookingId": "booking-id"
}
```

Response `200`:

```json
{
  "gatewayUrl": "https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=PAY&SESSIONKEY=..."
}
```

Backend behaviour:

- Reads fare from `bookings.fareBdt`.
- Sends `currency=BDT` and `total_amount` as a two-decimal string, e.g. `620.00`.
- Generates a unique `tranId` and stores `sessionKey`.
- Sets `success_url`, `fail_url`, `cancel_url`, and `ipn_url` to backend routes.
- Passes `value_a = bookingId` for correlation.
- Sends only minimal customer fields: primary passenger name (first by seat number), booking contact email, contact phone, city/country `Bangladesh`.
- Refuses if hold expired.
- Accepts no card fields and no client-supplied amount.

Errors: `UNAUTHORIZED`, `BOOKING_NOT_FOUND`, `NOT_OWNER`, `HOLD_EXPIRED`, `PAYMENT_PROVIDER_ERROR`.

### POST `/api/v1/payments/ipn`

Access: Public server-to-server from SSLCommerz

Content type: form-encoded POST.

Required fields: `tran_id`, `val_id`, `status`.

Backend behaviour:

1. Reject missing `tran_id` or `val_id` with `400 VALIDATION_ERROR`.
2. If `val_id` already exists in `paymentNotifications`, return `200` with no state change.
3. Call Order Validation API with `val_id`, store id, store password, `format=json`.
4. Accept only validation `status` of `VALID` or `VALIDATED`.
5. Verify validated `tran_id`, `amount`, and `currency: "BDT"` match the booking.
6. Run lazy expiry.
7. Confirm only if hold is still active; otherwise record `succeeded_unfulfilled` and exception flag.
8. Send one confirmation email after confirmation.
9. Store `val_id` and return `200`.

Response `200`:

```json
{ "received": true }
```

Errors: `400 VALIDATION_ERROR`, `400 PAYMENT_NOT_VALIDATED`, `500 PROCESSING_ERROR`.

### Success, fail, and cancel returns

SSLCommerz redirects the browser to these configured backend routes (actual implementation prefix: `/api/v1/payments/...`):

| Route | Purpose |
| --- | --- |
| `POST /api/v1/payments/success` | Receives callback, validates with SSLCommerz Order Validation API, and confirms only on a validated match via the same idempotent service as IPN. Then redirects to the frontend result page based on the actual backend result (never show a successful payment state when validation fails or the payment remains pending). Never confirms from callback data alone. |
| `POST /api/v1/payments/fail` | Redirect to frontend `/payment/failure`; never confirms. |
| `POST /api/v1/payments/cancel` | Redirect to frontend `/payment/cancel`; never confirms. |

`POST /api/v1/payments/ipn` remains supported as a fallback and uses the same idempotent validation-and-confirmation service. Simultaneous `/success` and `/ipn` callbacks must be safe (existing processing lease + conditional updates). The frontend then calls `GET /api/v1/bookings/:bookingId` (or reference) to show authoritative state.

### Sandbox test data

| Purpose | Official SSLCommerz sandbox test data |
| --- | --- |
| Visa success | Card `4111111111111111`, expiry `12/26`, CVV `111` |
| Mastercard success | Card `5111111111111111`, expiry `12/26`, CVV `111` |
| Amex success | Card `371111111111111`, expiry `12/26`, CVV `111` |
| Mobile OTP | `111111` or `123456` |
| Failure/cancel | Use SSLCommerz sandbox flow that returns status `FAILED` or `CANCELLED` |

No real money moves. No card detail is stored by the app.

---

## 10. Admin exceptions

### GET `/api/admin/exceptions`

Access: A

Returns bookings where `exceptionFlag` is true, i.e. validated payment succeeded after hold expiry.

Response `200`:

```json
{
  "exceptions": [
    {
      "bookingId": "booking-id",
      "reason": "PAYMENT_AFTER_HOLD_EXPIRY",
      "paymentStatus": "succeeded_unfulfilled",
      "bookingStatus": "expired",
      "createdAt": "2026-11-28T11:00:00.000Z"
    }
  ]
}
```

This is an operational flag only. The app performs no refund.

---

## 11. Error code reference

| Code | HTTP | Meaning |
| --- | --- | --- |
| `UNAUTHORIZED` | 401 | Missing or invalid JWT/session on a protected endpoint. |
| `FORBIDDEN` | 403 | Role not allowed. |
| `NOT_FOUND` | 404 | Resource missing or hidden. |
| `VALIDATION_ERROR` | 400 | Invalid input or missing IPN field. |
| `SAME_STATION` | 400 | Origin equals destination. |
| `UNKNOWN_STATION` | 400 | Station code not found. |
| `INVALID_DATE` | 400 | Bad journey date. |
| `TRIP_NOT_FOUND` | 404 | Trip missing. |
| `INVALID_SEATS` | 400 | Seat numbers outside 1â€“100 or duplicated. |
| `SEAT_TAKEN` | 409 | A requested seat is no longer available. |
| `PARTIAL_SEATS` | 409 | Not all requested seats were available; no seats held. |
| `HOLD_EXPIRED` | 409 | Hold expired before checkout/confirmation. |
| `DUPLICATE_STATION` | 409 | Station code already exists. |
| `DUPLICATE_TRAIN` | 409 | Train number already exists. |
| `DUPLICATE_ROUTE` | 409 | Route name already exists. |
| `SEED_FAILED` | 500 | Trip/seat generation did not produce exactly 100 seats. |
| `BOOKING_NOT_FOUND` | 404 | Booking missing. |
| `NOT_OWNER` | 404 | Booking belongs to another user. |
| `PAYMENT_NOT_VALIDATED` | 400 | Validation failed or amount/tran_id/currency mismatch. |
| `PAYMENT_NOT_VERIFIED` | 409 | No validated IPN success. |
| `PROCESSING_ERROR` | 500 | IPN processing failed. |
| `PAYMENT_PROVIDER_ERROR` | 502 | SSLCommerz initiation/validation call failed. |
| `SERVICE_UNAVAILABLE` | 503 | Database or SMTP dependency failed. |

---

## 12. API boundaries

The following endpoints do **not** exist in MVP:

- `POST /api/bookings/:id/cancel`
- `PATCH /api/bookings/:id`
- `POST /api/refunds`
- `POST /api/staff/bookings`
- `GET /api/reports`
- `POST /api/tracking`
- `POST /api/waitlist`
- Any endpoint accepting capacity, class, route fare, date fare, passenger-type fare, card number, CVV, or bank details.

