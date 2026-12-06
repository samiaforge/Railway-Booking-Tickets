# System Architecture â€” Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 2.0 â€” SSLCommerz and public-search update |
| Date | 28 November 2026 |
| Status | Authoritative design |
| Stack | Next.js (`web/`) Â· Express.js with TypeScript (`api/`) Â· MongoDB Atlas Â· Better Auth Â· SSLCommerz sandbox Â· Nodemailer with SMTP Â· single Vercel project |
| Currency / country | BDT / Bangladesh |
| Time zone | `Asia/Dhaka` |

---

## 1. Architecture summary

The system has these deployed parts and external services:

```text
Browser (Next.js app)
   â”‚  HTTPS
   â–¼
Single Vercel project
   â”œâ”€ Next.js app (`web/`)
   â””â”€ Express TypeScript Vercel Functions under `/api` (`api/`)
   â”‚  public REST + JWT for protected REST + Better Auth cookie
   â–¼
MongoDB Atlas M0

SSLCommerz sandbox (hosted payment page)
   â”‚  IPN POST + Order Validation API
   â–¼
Express TypeScript Vercel Function under `/api`
   â”‚  Nodemailer/SMTP after confirmation
   â–¼
SMTP provider
```

There is **no** separate auth service, no queue, no cache, no worker, no second database, and no microservice.

---

## 2. Components

### 2.1 Next.js frontend (`web/`)

- Built with Next.js; the JavaScript or TypeScript choice must be decided before frontend implementation.
- Styled with Tailwind CSS and a small set of Shadcn UI components.
- Allows public search and public seat viewing.
- Uses `better-auth/react` client and JWT/admin client plugins.
- Stores the JWT in memory, not `localStorage`, to reduce XSS exposure.
- Sends `Authorization: Bearer <token>` only to protected Express REST endpoints.
- Redirects to the SSLCommerz-hosted page for payment.
- Does not store or render card fields.
- Shows a persistent fictional-data banner and a sandbox-payment notice.

### 2.2 Express backend (`api/`)

- Express.js with TypeScript.
- Deployed as Vercel Functions under `/api` in the same Vercel project as the Next.js app.
- Mounts Better Auth at `/api/auth/*`.
- Exposes custom REST endpoints under `/api/...`.
- Owns all authorization, pricing, seat state, booking status, and payment validation.
- Initiates SSLCommerz sessions, receives IPN, calls the Order Validation API, and deduplicates `val_id`.
- Uses structured logs with actor, action, entity, and timestamp.

### 2.3 MongoDB Atlas M0

- Single database, multiple collections.
- Better Auth adapter mode without transactions.
- App-level atomic updates for seats.
- Unique indexes for seats, references, train codes/numbers, `tranId`, and `val_id`.

### 2.4 SSLCommerz sandbox

- Hosted payment page at `sandbox.sslcommerz.com`.
- Backend creates a session with a server-side BDT amount.
- Backend receives IPN and validates with the official Order Validation API.
- Sandbox test data only; no live store credentials and no real money.
- Fail/cancel return URLs are for display only. The `/api/v1/payments/success` callback may trigger server-side validation/confirmation, but only a matching SSLCommerz Order Validation API result is proof for confirmation (never raw callback data). IPN remains a supported fallback using the same idempotent service.

### 2.5 SMTP provider

- Used only after confirmed booking.
- Credentials supplied through environment variables.
- Failure is logged; booking remains confirmed.

---

## 3. Authentication design

### 3.1 Better Auth instance

The Express app creates one Better Auth instance configured with:

- MongoDB adapter using only the database object (no client/transactions on M0).
- Email/password authentication.
- Admin plugin with default role `passenger`.
- JWT plugin.
- `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` from environment variables.

### 3.2 Session and JWT relationship

Official Better Auth guidance says the JWT plugin is **not a replacement for the normal session**. This project follows that guidance:

- Better Auth session cookie remains the primary login session for `/api/auth/*`.
- The JWT plugin provides a signed token through `/api/auth/token`.
- The Next.js client obtains that JWT after login and sends it to protected Express REST endpoints.
- Express verifies the JWT using the JWKS from `/api/auth/jwks`.
- JWT payload is limited to user id, email, and role.
- JWT expiry is short; the client re-fetches using the active Better Auth session.

### 3.3 Role enforcement

Roles are `passenger`, `operator`, `admin`.

Rules:

1. Public registration always creates `passenger`.
2. Role is never read from request bodies in custom endpoints.
3. Public GET endpoints do not require a token; all state-changing endpoints do.
4. Every protected custom endpoint resolves role from verified JWT/session.
5. Operator may manage trains, schedules, trips, and fares; may view bookings read-only.
6. Admin may do everything Operator can do, plus stations, routes, users/roles, and exceptions.
7. No role can manually create or amend a booking.

---

## 4. Request flows

### 4.1 Public browse flow

```text
Public visitor â†’ GET /api/stations
               â†’ GET /api/search?from=...&to=...&date=...
               â†’ GET /api/trips/:tripId/seats
```

No token is required. These endpoints are read-only.

### 4.2 Passenger booking and payment flow

```text
1. Next.js client -> POST /api/auth/sign-in/email
2. Next.js client -> GET  /api/auth/token
3. Next.js client -> POST /api/bookings/hold { tripId, seatNumbers, contactEmail, contactPhone, passengers[] }
       backend:
         - lazy-expire old holds
         - atomically hold all requested seats
         - validate one passenger per selected seat (name/age/gender, optional ID type/last4)
         - insert hold + pending booking with passenger assignments
4. Next.js client â†’ POST /api/payments/checkout-session { bookingId }
       backend:
         - lazy-expire again
         - refuse if hold expired
         - create SSLCommerz sandbox session with BDT amount and tranId
5. Next.js client â†’ redirect browser to SSLCommerz GatewayPageURL
6. SSLCommerz â†’ POST /api/payments/ipn
       backend:
         - require tran_id and val_id
         - deduplicate val_id
         - call Order Validation API
         - verify status VALID/VALIDATED, matching tran_id, BDT amount
         - lazy-expire again
         - if paid and hold active: book seats, confirm, generate reference, send email
         - if paid but hold expired: mark exception, do not confirm
7. SSLCommerz â†’ success/fail/cancel return URL
       backend redirects to Next.js page; page fetches authoritative status
8. Next.js client â†’ GET /api/bookings/:reference
```

The success URL is **not** proof of payment. Only validated IPN data is.

### 4.3 Lazy expiry flow

```text
Any availability/hold/checkout/IPN request
   â†’ releaseExpiredHolds()
   â†’ find active holds with expiresAt <= now
   â†’ mark hold expired if still active
   â†’ release seats only where holdId matches
   â†’ mark pending booking expired
```

No cron job or always-on worker exists.

### 4.4 Catalogue flow

```text
Operator/Admin login â†’ JWT â†’ create/edit train with fixed fare
                     â†’ create/edit schedule
                     â†’ generate trips
                     â†’ system copies fare and creates 100 seats
                     â†’ public search reflects changes immediately
```

Admin alone manages stations and routes before trains can reference them.

### 4.5 Admin user-management flow

```text
Admin login â†’ Better Auth admin endpoint listUsers / setRole
            â†’ role stored in Better Auth user document
            â†’ subsequent JWTs include updated role
```

---

## 5. Single Vercel project deployment model

### 5.1 Frontend

- Next.js app in `web/` deployed in the same Vercel project as the API.
- Client-exposed API base URL uses `NEXT_PUBLIC_API_URL`.
- No secrets in client environment variables except public URLs.

### 5.2 Backend

- Express TypeScript app in `api/` exported as Vercel Functions under `/api`.
- `vercel.json` routes `/api/(.*)` to the Express handler.
- Better Auth catch-all route is mounted before `express.json()`.
- SSLCommerz IPN route accepts form-encoded POST data.
- MongoDB connection is reused across warm invocations when possible; no in-memory-only truth.

### 5.3 Why this fits Vercel

- Request-driven API calls match Vercel Functions.
- No long-running process is required.
- Lazy expiry replaces a background worker.
- Email sending is attempted during IPN processing; if slow, keep it short and log the result. No durable queue is introduced in MVP.

### 5.4 CORS

Backend allows only:

- `CORS_ORIGIN` as the Next.js frontend origin.
- Credentials enabled for Better Auth cookies.
- Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS.
- Headers: Content-Type, Authorization.

SSLCommerz IPN and return requests are server-to-server or browser redirects to configured URLs; they do not rely on the app's CORS policy.

---

## 6. Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | API | Atlas connection string. |
| `BETTER_AUTH_SECRET` | API | Better Auth signing/encryption secret. |
| `BETTER_AUTH_URL` | API | Backend base URL for auth issuer/audience. |
| `JWT_ISSUER` / `JWT_AUDIENCE` | API | Optional explicit JWT values; default to Better Auth URL. |
| `NEXT_PUBLIC_API_URL` | Web | Backend base URL exposed to the Next.js client. |
| `CORS_ORIGIN` | API | Allowed Next.js frontend origin and redirect base. |
| `SSLCOMMERZ_STORE_ID` | API | Sandbox store id. |
| `SSLCOMMERZ_STORE_PASSWORD` | API | Sandbox store password. |
| `SSLCOMMERZ_API_URL` | API | Sandbox initiation URL, default `https://sandbox.sslcommerz.com/gwprocess/v4/api.php`. |
| `SSLCOMMERZ_VALIDATION_URL` | API | Sandbox validation URL, default `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | API | Confirmation email. |
| `EMAIL_MAX_ATTEMPTS` | API | Bounded email retry cap; documented value 3. |
| `EMAIL_LEASE_MS` | API | Email claim lease duration in ms; documented value 60000. |
| `HOLD_MINUTES` | API | Hold duration, default 10. |

No real value is committed. `.env.example` contains names and placeholders only. Live SSLCommerz credentials must never be added.

---

## 7. Security boundaries

| Boundary | Control |
| --- | --- |
| Browser â†’ public API | HTTPS, CORS allow-list for browser calls. |
| Browser â†’ protected API | JWT Bearer token, server role checks. |
| Registration â†’ role | Better Auth default role `passenger`; role input ignored. |
| Public browse â†’ booking | Search/seat GETs are read-only; hold requires login. |
| Passenger â†’ staff endpoints | Server role middleware returns `403`. |
| API â†’ seat inventory | Atomic conditional updates; unique index. |
| API â†’ SSLCommerz | Server-side session initiation; amount from database. |
| SSLCommerz â†’ API IPN | Order Validation API, `val_id` dedupe, amount/tran_id/currency checks. |
| Browser return URLs / callbacks | Fail/cancel display only. `/api/v1/payments/success` may trigger validation+confirmation only after Order Validation API match; `/api/v1/payments/ipn` fallback; same idempotent service/lease protection. |
| API â†’ email | SMTP credentials only in environment. |
| User data access | Passenger filtered by `userId`; staff read-only. |
| Secrets | Environment variables only; no source values. |

---

## 8. Error handling strategy

- Custom API errors use `{ error: { code, message } }`.
- Common codes: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SEAT_TAKEN`, `PARTIAL_SEATS`, `HOLD_EXPIRED`, `PAYMENT_NOT_VALIDATED`, `PAYMENT_PROVIDER_ERROR`, `SERVICE_UNAVAILABLE`.
- Invalid or unvalidated IPN returns `400` and changes no state.
- Database errors return `503` with a generic message; details go to server logs.
- Email failure never rolls back a confirmed booking.
- Vercel cold starts are safe because all truth is in MongoDB.

---

## 9. Logging and observability

Each state-changing request logs:

```text
timestamp | actorId | role | action | entity | entityId | result
```

Required log events:

- registration, sign-in, role change
- train/fare edit, trip generation
- hold created, hold rolled back, hold expired
- checkout session created
- IPN received, duplicate ignored, validation completed, confirmation completed
- email sent or failed
- late-success exception

Logs must not contain card data, passwords, store passwords, secrets, or full identity numbers.

---

## 10. Explicitly absent from architecture

- PostgreSQL/SQLite.
- Redis, cache layer, queue, worker, cron.
- Microservices.
- Separate static frontend host or second Vercel project.
- Custom auth or Express sessions.
- Refund service.
- Cancellation workflow.
- Staff booking creation/amendment.
- Card form or card storage.
- Live SSLCommerz credentials.
- Real-time tracking.
- Advanced analytics.
- Kubernetes/Docker production setup.
