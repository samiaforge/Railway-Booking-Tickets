# Development Timeline, Testing, and Deployment Plan — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 2.0 — SSLCommerz, public search, fixed fare, named passenger |
| Date | 28 November 2026 |
| Status | Authoritative execution plan |
| Sources | `docs/02-requirements.md`, `docs/03-mvp-scope.md`, `docs/04-mongodb-design.md`, `docs/05-architecture.md`, `docs/06-api-documentation.md`, `docs/07-uiux-design.md` |
| Current state | Planning only. No application code has been written. |
| Currency / country | BDT / Bangladesh |
| Time zone | `Asia/Dhaka` |

---

## 1. Purpose

This document answers three practical questions:

1. **What should be built each week?**
2. **How do we know a feature is really finished?**
3. **How do we put the finished MVP online safely?**

It follows the final MVP scope only. Any item not listed here is out of scope unless the planning documents are updated and approved first.

---

## 2. Execution constraints

| Constraint | Decision |
| --- | --- |
| Developer | One beginner full-stack developer. |
| Time | 10–12 hours per week for 12 weeks. |
| Frontend | React JavaScript, Tailwind CSS, Shadcn UI components where useful. |
| Backend | Node.js + Express, deployed as a Vercel Function-compatible app. |
| Database | MongoDB Atlas M0 only. No PostgreSQL, SQLite, or second database. |
| Auth | Better Auth with MongoDB adapter, admin plugin, and JWT plugin. No custom auth and no Express sessions. |
| Search | Public. Login required only for hold, booking, payment, ticket, and history. |
| Catalogue | Operator/Admin manage trains, schedules, trips, and fixed fares. Admin alone manages stations/routes. |
| Capacity | Fixed at exactly 100 seats per trip; no editing. |
| Passenger | Exactly one required named passenger per booking; buyer may be a different person. |
| Payment | SSLCommerz sandbox hosted checkout. Backend receives IPN and validates with Order Validation API. No card fields. No live keys. |
| Email | SMTP through environment variables. One confirmation email after validated success. |
| Expiry | Lazy cleanup on availability/hold/checkout/IPN requests. No cron or worker. |
| Staff writes | No manual booking creation or amendment. Staff only view. |
| Excluded | Cancellation, refunds, waitlists, RAC, quotas, classes, auto-assignment, real tracking, mobile apps, advanced analytics, external railway integration. |

---

## 3. Definition of Done

A feature is done only when all of the following are true:

1. The requirement IDs from `docs/02-requirements.md` are implemented.
2. The relevant automated test from Section 5 passes.
3. The behaviour is demonstrated once in the running app.
4. API errors use the agreed `{ error: { code, message } }` shape.
5. Role checks and ownership checks are enforced on the server.
6. No secret, live store credential, card detail, or personal data is hard-coded.
7. State-changing actions are logged with actor, action, entity, and timestamp.
8. Planning docs are updated if the feature changed the agreed design.
9. No out-of-scope feature was added to “make it easier.”

---

## 4. Week-by-week build plan

The feature IDs refer to `docs/03-mvp-scope.md`.

| Week | Hours | Features | Build focus | Exit criteria |
| --- | --- | --- | --- | --- |
| **0 — Setup and seed** | 8–10 | MVP-01, MVP-02 | Create repo structure (`apps/web`, `apps/api`, `docs`, `db/seed`, `tests`), `.env.example`, local dev startup, fictional-data banner, Atlas M0 connection, seed script. | App starts locally; seed contains 20 stations, 5 routes, 10 trains with fixed fares, 30 trips, 3,000 seats, and 3 demo users; banner visible; no real secrets in repo. |
| **1 — Auth foundation** | 10–12 | MVP-03, MVP-04 | Configure Better Auth with MongoDB adapter **without client/transactions**, email/password, admin plugin, JWT plugin, JWKS, `/api/auth/*`, role middleware. Create first Admin out of band. | Public signup always creates `passenger` even if `role: admin` is sent; 3 roles can log in; JWT verifies at JWKS; anonymous protected request gets `401`; Passenger calling Admin endpoint gets `403`. |
| **2 — Admin catalogue part 1** | 8–10 | MVP-05 | Station and route create/edit APIs and Admin screens. | Admin can create a valid route; duplicates rejected; Passenger and Operator cannot access Admin catalogue writes. |
| **3 — Catalogue part 2** | 10–12 | MVP-06 | Train with fixed fare, schedule, trip generation, 100-seat generation, unique seat index. | A generated trip has exactly seats 1–100 and a copied fare; duplicate seat insert fails; editing train fare does not change existing trips; no capacity field exists. |
| **4 — Public search and availability** | 8–10 | MVP-07, MVP-08 | Search by from/to/date using route order; public result cards; public trip/seat APIs. | Anonymous search returns trips; same origin/destination rejected; availability differs between two trips of same train; BD-time arrival `+1 day` shown. |
| **5 — Seat UI and hold** | 12 | MVP-09–MVP-12 | Public 10×10 grid view, login gate, named passenger form, atomic all-or-none hold, pending booking, 10-minute expiry, lazy cleanup. | Two concurrent requests for one seat produce one winner; partial conflict rolls back all held seats; expired hold released on next API request; browser clock change does not extend hold; anonymous hold returns `401`. |
| **6 — SSLCommerz payment** | 12 | MVP-13–MVP-15 | Sandbox session initiation, IPN listener, Order Validation API, `val_id` dedupe, amount/tran_id/currency checks, confirmation, failure/cancel handling, late-success exception. | Official sandbox Visa card confirms; sandbox failure/cancel releases seats; return URL alone confirms nothing; replayed `val_id` causes no second email; late success is flagged, not confirmed. |
| **7 — Ticket, history, email** | 10–12 | MVP-16, MVP-17 | Generate reference on confirmation; ticket with one named passenger and total paid; buyer history; SMTP email and `emailStatus`. | Confirmed booking has one unique reference; Passenger cannot open another Passenger's booking; email contains reference, train, passenger, seats, total paid; failed email does not un-confirm booking. |
| **8 — Staff views** | 8–10 | MVP-18 | Operator catalogue and read-only bookings; Admin user management and exceptions. | RBAC matrix in Section 5.2 passes; Operator cannot assign roles or manage stations/routes; no staff booking writes exist. |
| **9 — Hardening** | 10–12 | MVP-19 | Full automated tests, error format, logging review, responsive polish, accessibility labels, README, scope audit. | All automated and manual checks in Section 5 pass; no stale Stripe/PostgreSQL/SQLite/custom-auth/class/segment/cancellation/refund requirement remains outside historical or explicit exclusion sections. |
| **10 — Deployment** | 10–12 | MVP-20 | Deploy backend and frontend on Vercel, configure Atlas, SSLCommerz sandbox return/IPN URLs, SMTP, CORS, seed deployed database, run smoke test. | Deployed `/api/health` and `/api/auth/ok` respond; deployed end-to-end booking succeeds; IPN visible in SSLCommerz sandbox; CORS rejects unapproved origin; no secret appears in client bundle. |
| **11 — Buffer and sign-off** | 8–10 | Fixes and handover | Fix deployment bugs, write demo script, final README, final scope review. | A new developer can follow the README from zero to deployed demo; final go/no-go checklist in Section 7 is complete. |

### Full-time compression

If development becomes full-time, Weeks 0–3 can be compressed into one week and Weeks 4–9 into three weeks. Do **not** compress or skip:

- Week 1 role-safety tests.
- Week 5 atomic hold and rollback tests.
- Week 6 IPN validation and `val_id` deduplication.
- Week 10 deployed IPN and CORS verification.

---

## 5. Testing checklist

Mark each item `Pass`, `Fail`, or `N/A` with date and evidence.

### 5.1 Core domain and safety tests

| ID | Test | Expected result | Week |
| --- | --- | --- | --- |
| T-01 | Register with `role: "admin"` in request body. | Account created as `passenger`. | 1 |
| T-02 | Passenger calls Admin user-list endpoint. | `403 FORBIDDEN`. | 1 |
| T-03 | Operator calls role-change endpoint. | `403 FORBIDDEN`. | 1 |
| T-04 | Admin changes a user to Operator, then to Passenger. | Role changes succeed through Better Auth admin only. | 1, 8 |
| T-05 | Call protected API without JWT. | `401 UNAUTHORIZED`. | 1 |
| T-06 | Alter JWT payload and resend. | `401 UNAUTHORIZED`; JWKS signature check fails. | 1 |
| T-07 | Anonymous search by from/to/date. | `200` with matching trips. | 4 |
| T-08 | Anonymous seat view. | `200` with exactly 100 seats, read-only. | 4 |
| T-09 | Anonymous hold attempt. | `401`; no seat changes. | 5 |
| T-10 | Create duplicate station code. | `409 DUPLICATE_STATION`. | 2 |
| T-11 | Create route with one stop or repeated station. | `400 VALIDATION_ERROR`. | 2 |
| T-12 | Generate trips for dates that do not match weekday rule. | No trip generated for those dates. | 3 |
| T-13 | Generate one trip. | Exactly 100 `tripSeats` documents numbered 1–100. | 3 |
| T-14 | Duplicate seat 12 insert for same trip. | Unique index rejects second insert. | 3 |
| T-15 | Edit train fare after trip generation. | New trip uses new fare; old trip keeps old fare. | 3 |
| T-16 | Search with same origin and destination. | `400 SAME_STATION`. | 4 |
| T-17 | Search trip where destination comes before origin in route order. | Not returned. | 4 |
| T-18 | View seats for trip A and trip B of same train. | Availability counts independent. | 4 |
| T-19 | Two concurrent holds for seat 12. | Exactly one succeeds; other gets `SEAT_TAKEN`. | 5 |
| T-20 | Request seats `[11, 12, 13]` where only 12 available. | No seats held; `PARTIAL_SEATS`. | 5 |
| T-21 | Send forged `status: "booked"` with seat numbers. | Backend ignores it. | 5 |
| T-22 | Hold expiry time check. | `expiresAt` is server time + 10 minutes. | 5 |
| T-23 | Change browser clock after hold. | Server expiry unchanged. | 5 |
| T-24 | Wait until hold expires, then call seat endpoint. | Seats return `available` before count. | 5 |
| T-25 | Stale cleanup tries to release seat owned by newer hold. | Release requires matching `holdId`; newer hold stays held. | 5 |
| T-26 | Try checkout after hold expiry. | `HOLD_EXPIRED`; no SSLCommerz session created. | 5, 6 |
| T-27 | Hold with empty passenger name. | `VALIDATION_ERROR`; no hold created. | 5 |
| T-28 | Buyer account differs from named passenger. | Ticket/email show named passenger; history owned by buyer. | 5, 7 |
| T-29 | Check checkout amount and currency. | `total_amount` equals booking `fareBdt` as `xxx.00`; `currency=BDT`; no client-supplied amount accepted. | 6 |
| T-30 | Inspect React forms and bundle. | No card number, CVV, expiry date, or bank fields. | 6 |
| T-31 | IPN missing `tran_id` or `val_id`. | `400 VALIDATION_ERROR`; no database change. | 6 |
| T-32 | Validation API returns `INVALID_TRANSACTION`. | `400 PAYMENT_NOT_VALIDATED`; no confirmation. | 6 |
| T-33 | Validated amount mismatch. | `400 PAYMENT_NOT_VALIDATED`; no confirmation; log alert. | 6 |
| T-34 | Validated currency not BDT. | `400 PAYMENT_NOT_VALIDATED`; no confirmation. | 6 |
| T-35 | Replay same `val_id`. | `200`; no second confirmation or email. | 6 |
| T-36 | Sandbox Visa success. | IPN validation confirms; seats `booked`; reference generated. | 6 |
| T-37 | Sandbox `FAILED` status. | Booking `failed`; seats released; no ticket. | 6 |
| T-38 | Sandbox `CANCELLED` status / cancel return. | Booking `cancelled`; seats released; no ticket. | 6 |
| T-39 | Manually open success URL. | UI shows “payment not validated”; no ticket. | 6 |
| T-40 | Validated success after hold expiry. | Booking `expired`; payment `succeeded_unfulfilled`; exception flag set. | 6 |
| T-41 | Confirm same booking twice via replay. | One reference, one ticket, one email attempt. | 6, 7 |
| T-42 | Passenger opens another Passenger's booking. | `404 NOT_FOUND`. | 7 |
| T-43 | SMTP unavailable during confirmation. | Booking stays `confirmed`; `emailStatus: failed`; error logged. | 7 |
| T-44 | Search UI/API for staff booking writes. | No create/amend endpoint or control exists. | 8, 9 |
| T-45 | Search UI/API for cancel/refund endpoints. | No endpoint, button, status, or collection exists. | 7, 9 |
| T-46 | Check response shape on custom API errors. | All use `{ error: { code, message } }`. | 9 |
| T-47 | Inspect logs for state changes. | Actor, action, entity, timestamp present; no card/password/store password. | 9 |
| T-48 | Repository secret scan. | No real key, password, connection string, or live SSLCommerz credential. | 9, 10 |
| T-49 | Test deployed CORS with unapproved origin. | Rejected; approved origin works with credentials. | 10 |
| T-50 | Restart/cold-start deployed API. | Truth remains in MongoDB; no in-memory-only booking state. | 10 |

### 5.2 Role/access matrix

| Endpoint or page | Anonymous | Passenger | Operator | Admin |
| --- | --- | --- | --- | --- |
| Search trips | Yes | Yes | Yes | Yes |
| View seats | Yes | Yes | Yes | Yes |
| Hold seats | `401` | Yes | `403` | `403` |
| Checkout own booking | `401` | Yes | `403` | `403` |
| Own booking history | No | Yes | No staff data | No booking action |
| Staff booking list | `401` | `403` | Yes, read-only | Yes, read-only |
| Train/schedule/trip/fare write | `401` | `403` | Yes | Yes |
| Station/route write | `401` | `403` | `403` | Yes |
| User role change | `401` | `403` | `403` | Yes |
| Exception list | `401` | `403` | `403` | Yes |
| Staff booking create/amend | Not available | Not available | Not available | Not available |
| Cancel/refund | Not available | Not available | Not available | Not available |

### 5.3 Manual browser checklist

- [ ] Fictional-data banner visible on public and logged-in pages.
- [ ] Public search works without login at 1366×768 with two-column layout.
- [ ] Public seat grid shows exactly 100 numbered buttons and a login prompt.
- [ ] Mobile width 375 px shows 5 columns × 20 rows with no horizontal scroll.
- [ ] Available, selected, held, booked, and expired states visible by text and colour.
- [ ] Register page has no role selector.
- [ ] Passenger form states that one ticket has one named passenger and buyer may differ.
- [ ] Hold countdown uses server expiry and shows reselect dialog on expiry.
- [ ] SSLCommerz page states it is sandbox and no real money is charged.
- [ ] Success/fail/cancel pages fetch backend status instead of trusting URL.
- [ ] Ticket shows reference, train, named passenger, seats, total paid, and statuses.
- [ ] History shows reference, train details, passenger, total paid, confirmation status.
- [ ] No Create, Amend, Cancel, Refund, Waitlist, or Report control appears for staff.
- [ ] Admin pages hidden from Passenger and Operator navigation.

### 5.4 Manual SSLCommerz sandbox checklist

| Purpose | Official test data / flow | Expected |
| --- | --- | --- |
| Visa success | `4111111111111111`, exp `12/26`, CVV `111` | IPN validates; booking confirmed; ticket and email generated. |
| Mastercard success | `5111111111111111`, exp `12/26`, CVV `111` | Same as above. |
| Amex success | `371111111111111`, exp `12/26`, CVV `111` | Same as above. |
| OTP prompt | `111111` or `123456` | Sandbox OTP accepted. |
| Failure | Sandbox flow returning `FAILED` | Booking failed; seats released. |
| Cancellation | Cancel on gateway or status `CANCELLED` | Booking cancelled; seats released. |
| Duplicate IPN | Resend same `val_id` | No duplicate confirmation/email. |

Use only SSLCommerz **sandbox** store credentials. Never switch the project to live credentials during development or demo.

---

## 6. Step-by-step deployment guide

Deployment order matters: database first, backend second, auth bootstrap third, frontend fourth, then SSLCommerz IPN/return URLs and SMTP verification.

### 6.1 Before deployment

Confirm all of the following:

- All Section 5 automated tests pass locally.
- All Section 5 manual browser checks pass locally.
- `.env.example` lists every required variable with placeholder values only.
- Real `.env` files are ignored by version control.
- SSLCommerz account is in **sandbox mode** with a sandbox Store ID and Store Password.
- SMTP test inbox or provider account is available.
- Vercel account can create two projects (frontend and backend) or one monorepo project with both apps configured.

### 6.2 MongoDB Atlas M0 setup

1. Create an Atlas account.
2. Create an **M0 free/shared** cluster in a region close to the demo audience.
3. Create a database user with a strong password.
4. Configure Network Access for Vercel egress using Atlas's recommended M0 setting with a strong database-user password.
5. Copy the MongoDB connection URI and set the database name, e.g. `railway_demo`.
6. Set `MONGODB_URI` in the backend Vercel project only.
7. Verify Better Auth collections and app unique indexes can be created.
8. Confirm the adapter runs without transactions on M0: pass the database object, not a transaction-capable client.
9. Run the seed process once after backend deployment.
10. Do not add a second SQL database, queue, cache, or worker.

### 6.3 Backend deployment on Vercel

1. In Vercel, import the repository and select the Express backend app as the function source.
2. Configure the build so the Express app is exported as a Vercel-compatible handler.
3. Add a rewrite so `/api/(.*)` reaches the Express handler.
4. Mount Better Auth at `/api/auth/*` before JSON body parsing.
5. Ensure `/api/payments/ipn` accepts form-encoded POST data.
6. Add backend environment variables only:
   - `MONGODB_URI`
   - `BETTER_AUTH_SECRET`
   - `BETTER_AUTH_URL`
   - `JWT_ISSUER` and `JWT_AUDIENCE` if explicit values are used
   - `CORS_ORIGIN`
   - `SSLCOMMERZ_STORE_ID`
   - `SSLCOMMERZ_STORE_PASSWORD`
   - `SSLCOMMERZ_API_URL` = `https://sandbox.sslcommerz.com/gwprocess/v4/api.php`
   - `SSLCOMMERZ_VALIDATION_URL` = `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`
   - `SMTP_HOST`
   - `SMTP_PORT`
   - `SMTP_USER`
   - `SMTP_PASSWORD`
   - `MAIL_FROM`
   - `HOLD_MINUTES` with default `10`
7. Deploy.
8. Open `https://<backend-domain>/api/health`; expect `{ "status": "ok", "service": "railway-api" }`.
9. Open `https://<backend-domain>/api/auth/ok`; expect Better Auth's health response.
10. Check function logs for MongoDB connection errors.

### 6.4 First Admin and seed data

1. Create the first Admin through the Better Auth admin/CLI process, not through public registration.
2. Verify the Admin role in the Better Auth-managed `user` collection.
3. Log in as Admin and create/promote the demo Operator through Better Auth admin endpoints.
4. Seed 20 fictional stations, 5 routes, 10 trains with fixed fares, schedules, 30 trips, and 100 seats per trip.
5. Verify counts: 20 stations, 5 routes, 10 trains, 30 trips, 3,000 seats.
6. Verify demo Passenger, Operator, and Admin accounts exist.
7. Confirm no seed value copies official Bangladesh Railway data.

### 6.5 Frontend deployment on Vercel

1. Create a second Vercel project for the React app, or configure the monorepo build to use `apps/web`.
2. Set `VITE_API_URL` to the deployed backend origin.
3. Set `VITE_CLIENT_URL` to the deployed frontend origin.
4. Do not put `MONGODB_URI`, SSLCommerz store password, SMTP credentials, or `BETTER_AUTH_SECRET` in frontend variables.
5. Deploy.
6. Confirm the fictional-data banner is visible on the public login/search page.
7. Register one test Passenger through the public UI; confirm role is `passenger`.
8. Confirm public search works with no token.
9. Log in and confirm protected API requests carry the Better Auth JWT.
10. Confirm no card fields appear in the React bundle or rendered pages.

### 6.6 CORS configuration

1. Set `CORS_ORIGIN` on the backend to the exact frontend Vercel URL.
2. Do not use `*` because Better Auth cookies require credentials.
3. Allow credentials, GET, POST, PUT, PATCH, DELETE, and OPTIONS.
4. Allow `Content-Type` and `Authorization` headers.
5. Test from approved and unapproved origins.
6. Remember SSLCommerz IPN/return requests do not depend on browser CORS.

### 6.7 SSLCommerz sandbox and IPN setup

1. Confirm the SSLCommerz merchant panel is in **sandbox/test** mode.
2. Copy sandbox Store ID and Store Password into backend env variables. Never use live credentials.
3. Configure these backend URLs in the SSLCommerz merchant panel / initiation request:
   - IPN URL: `https://<backend-domain>/api/payments/ipn`
   - Success URL: `https://<backend-domain>/api/payments/success`
   - Fail URL: `https://<backend-domain>/api/payments/fail`
   - Cancel URL: `https://<backend-domain>/api/payments/cancel`
4. Redeploy the backend after changing environment variables.
5. Initiate a test payment and confirm SSLCommerz returns `status: SUCCESS`, `sessionkey`, and `GatewayPageURL`.
6. Pay with official sandbox Visa test card `4111111111111111`, expiry `12/26`, CVV `111`; OTP `111111` or `123456` if prompted.
7. Confirm IPN is received and Order Validation API returns `VALID` or `VALIDATED`.
8. Confirm backend checks `tran_id`, BDT amount, and `val_id` before confirming.
9. Replay/send the same notification again and confirm no second email or confirmation.
10. Run a sandbox failure/cancel flow and confirm seats are released.
11. Verify no card data is stored by the app.

For local development, SSLCommerz needs a publicly reachable HTTPS IPN URL. Use a Vercel preview deployment or the official sandbox tooling; do not expose a plain local HTTP endpoint as the production IPN URL.

### 6.8 SMTP setup

1. Choose an SMTP provider or test inbox.
2. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` in backend environment variables.
3. Use a provider-approved sender address.
4. Trigger one confirmed booking in deployed preview.
5. Verify email contains reference, train details, the one named passenger, seats, and total paid.
6. Verify `emailStatus` becomes `sent`.
7. Temporarily use invalid SMTP settings in preview to confirm failure handling: booking stays `confirmed`, `emailStatus` becomes `failed`, error logged.
8. Restore valid settings and redeploy.

### 6.9 Deployed end-to-end smoke test

1. Open deployed frontend URL.
2. Search for a seeded route and date without logging in.
3. View the public seat grid.
4. Register a new Passenger and log in.
5. Select two seats.
6. Enter a named passenger different from the account holder.
7. Hold seats and verify countdown.
8. Click **Pay with SSLCommerz** and complete sandbox payment with the official Visa test card.
9. Return through success URL.
10. Wait for IPN validation; open the ticket and verify reference, train, named passenger, seats, total paid, and statuses.
11. Check booking history shows reference, train details, passenger, total paid, and confirmation status.
12. Check SMTP inbox for confirmation email.
13. Log in as Operator and view the read-only booking list; confirm no create/amend controls.
14. Log in as Admin and verify user management and exceptions pages.
15. Repeat with sandbox failure/cancel and verify no ticket is issued.
16. Check backend logs for actor/action/entity/timestamp on all state changes.
17. Check SSLCommerz sandbox panel that only test transactions exist.

### 6.10 Deployment verification table

| Check | Expected | Done |
| --- | --- | --- |
| Backend health URL | `200 OK` | [ ] |
| Better Auth health URL | `200 OK` | [ ] |
| Public search without login | Works | [ ] |
| Public seat view | 100 seats, read-only | [ ] |
| Frontend banner | Visible | [ ] |
| Public signup role | `passenger` only | [ ] |
| Atlas M0 collections/indexes | Created | [ ] |
| 30 trips × 100 seats | 3,000 seats | [ ] |
| Fixed fare copied to trips | Verified | [ ] |
| CORS approved origin | Works with credentials | [ ] |
| CORS unapproved origin | Rejected | [ ] |
| SSLCommerz environment | Sandbox only | [ ] |
| IPN + Order Validation API | Confirms only after validation | [ ] |
| Duplicate `val_id` | No duplicate email/confirmation | [ ] |
| SMTP confirmation | Delivered and logged | [ ] |
| No staff booking writes | Absent | [ ] |
| No client secrets | None in frontend bundle | [ ] |
| No cancellation/refund UI or API | Absent | [ ] |
| No real money | Confirmed | [ ] |

### 6.11 Rollback and incident handling

1. If a deployment breaks, roll back to the previous Vercel deployment for that app.
2. Do not delete MongoDB data during rollback unless a developer explicitly confirms a clean demo reset.
3. If IPN/validation configuration is wrong, fix store credentials or URLs and redeploy; replay the notification from SSLCommerz sandbox where appropriate.
4. If SMTP fails, fix environment variables; confirmed bookings are not unconfirmed.
5. If validated payment succeeds after expiry, leave booking `expired`, keep payment `succeeded_unfulfilled`, and let Admin see the exception. The app performs no refund.
6. Record incidents with date, symptom, cause, and fix in the README or a simple log.

---

## 7. Final go/no-go checklist

The MVP is ready for demo only when every statement is true:

- [ ] A public visitor can search trips and view seats without login.
- [ ] A Passenger can register, log in, select seats, enter one named passenger, pay via SSLCommerz sandbox, view a ticket, and see booking history.
- [ ] The named passenger may be different from the buying account holder.
- [ ] A sandbox failed or cancelled payment releases seats and issues no ticket.
- [ ] Two simultaneous requests for one seat produce exactly one hold.
- [ ] Expired holds are released lazily without a worker or cron.
- [ ] Public registration cannot create Operator or Admin.
- [ ] Only Admin can assign privileged roles and manage stations/routes.
- [ ] Operator/Admin can manage trains, schedules, trips, and fixed fares but cannot create/amend bookings.
- [ ] Fare is fixed per train and snapshotted to trip and booking.
- [ ] Capacity is fixed at 100 and cannot be edited.
- [ ] Confirmation requires validated SSLCommerz IPN; return URLs never confirm.
- [ ] Duplicate `val_id` notifications do not create duplicate tickets or emails.
- [ ] Amount, `tran_id`, and BDT currency are verified before confirmation.
- [ ] One confirmation email is attempted through SMTP and its result recorded.
- [ ] Booking and payment statuses remain separate.
- [ ] The app runs on MongoDB Atlas M0 with no transactions and no SQL database.
- [ ] Express runs on Vercel Functions and all secrets are in environment variables.
- [ ] SSLCommerz is sandbox-only; no live credentials or real money.
- [ ] No card fields, staff booking writes, cancellation, refunds, classes, auto-assignment, quotas, waitlists, RAC, real tracking, mobile app, or advanced analytics exist in the MVP.
- [ ] Fictional-data and sandbox-payment notices are visible.
- [ ] README lets another developer reproduce the setup and demo.

---

## 8. Scope guardrails during implementation

If an implementation idea appears that is not in the final scope, record it in the Version 2 or Future section of `docs/03-mvp-scope.md` and continue the MVP. Do not add it silently.

Common examples to reject during MVP:

- “Require login before search.”
- “Let staff create a booking manually.”
- “Use SQLite locally because it is easier.”
- “Let the frontend send the fare, amount, or role.”
- “Add a quick cancel/amend/refund button.”
- “Make capacity configurable.”
- “Change fare by date, route, distance, or passenger type.”
- “Assign seats automatically to save UI work.”
- “Trust the SSLCommerz success return URL.”
- “Skip Order Validation API because IPN looks valid.”
- “Add a cron job for hold cleanup.”
- “Store card details temporarily for testing.”
- “Add classes or segment reuse because real railways do that.”
- “Use Express sessions because they seem simpler.”
- “Use live SSLCommerz credentials for a quick check.”

Each would require an explicit scope change, an SRS update, and a design update before any code is written.

---

## 9. Handover deliverables

By the end of Week 11, the repository should contain:

1. Final docs `01` through `08`.
2. `.env.example` with placeholders and no secrets.
3. Seed dataset and index setup.
4. Automated tests covering Section 5.1.
5. Manual test record covering Sections 5.3 and 5.4.
6. Deployed frontend URL, backend health URL, SSLCommerz sandbox IPN URL, and SMTP test inbox.
7. README with setup, demo script, role credentials, sandbox test cards, and known limitations.
8. A final note confirming no code was added outside the agreed MVP scope.
