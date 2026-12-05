# MVP Development Plan — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 3.0 — final MVP scope with SSLCommerz |
| Date | 28 November 2026 |
| Status | Authoritative delivery plan |
| Sources | `docs/01-project-research.md`, `docs/02-requirements.md` |
| Audience | One beginner full-stack developer working part-time |

## Purpose

This document turns the final SRS into a realistic build plan. Every feature below states its purpose, user, dependencies, and priority.

Guiding rule:

> Build the smallest believable booking app that proves public search, role safety, trip-specific 100-seat inventory, no double booking, backend-validated SSLCommerz sandbox payment, one passenger per selected seat, digital ticket, and email - then stop.

---

## Priority scale

| Priority | Meaning |
| --- | --- |
| **P0** | MVP. Blocks the first release. |
| **P1** | Version 2. Useful after MVP is stable; not implemented now. |
| **P2** | Lower-priority Version 2. |
| **P3** | Future scope. Requires a new scope decision before any work. |

---

# 1. MVP — essential features for the first working version

| ID | Feature | Purpose | User | Dependencies | Priority |
| --- | --- | --- | --- | --- | --- |
| MVP-01 | Project foundation, docs, `.env.example`, fictional-data banner | Reproducible local setup with fixed stack and no secrets in source. | Developer, All | None | **P0 — build 1** |
| MVP-02 | MongoDB Atlas connection and seed dataset | Provide stations, trains, routes, schedules, trips, fixed fares, 100 seats per trip, and 3 demo users. | Developer | MVP-01 | **P0 — build 2** |
| MVP-03 | Better Auth with MongoDB adapter | Registration, login, logout, session, admin plugin, JWT plugin, JWKS. | Passenger, Operator, Admin, Developer | MVP-02 | **P0 — build 3** |
| MVP-04 | Role guard middleware | Enforce Passenger/Operator/Admin permissions on the server. | All | MVP-03 | **P0 — build 4** |
| MVP-05 | Station and route management | Let Admin build the network that search uses. | Admin | MVP-04 | **P0 — build 5** |
| MVP-06 | Train, schedule, trip, and fixed-fare management | Keep train identity separate from dated trips; store fixed fare on train and snapshot it to trips. | Operator, Admin | MVP-05 | **P0 — build 6** |
| MVP-07 | Public trip search | Find valid trips by origin, destination, and date without login. | Public | MVP-05, MVP-06 | **P0 — build 7** |
| MVP-08 | Public seat availability API | Return exactly 100 trip-specific seats with current statuses. | Public | MVP-06, MVP-07 | **P0 — build 8** |
| MVP-09 | 10×10 seat grid | Let anyone view available/held/booked seats; require login to hold. | Public, Passenger | MVP-08 | **P0 — build 9** |
| MVP-10 | Passenger details form | Collect booking contact email/phone and one passenger per selected seat (name, age, gender, optional ID type + last 4 digits). | Passenger | MVP-09 | **P0 - build 10** |
| MVP-11 | Atomic hold creation | Hold all chosen seats or none; create pending booking and 10-minute expiry. | Passenger, System | MVP-08–MVP-10 | **P0 — build 11** |
| MVP-12 | Lazy hold expiry | Release expired holds on availability/hold/checkout/IPN requests; no worker. | System | MVP-11 | **P0 — build 12** |
| MVP-13 | SSLCommerz sandbox session | Backend creates hosted payment session with server-side BDT amount. | Passenger | MVP-11 | **P0 — build 13** |
| MVP-14 | IPN validation and confirmation | Receive IPN, call Order Validation API, deduplicate `val_id`, confirm booking, mark seats booked, generate reference. | System, Passenger | MVP-12, MVP-13 | **P0 — build 14** |
| MVP-15 | Failure/cancel/expiry handling | Release seats and mark booking failed/cancelled/expired; flag late success for Admin. | System, Passenger, Admin | MVP-12, MVP-14 | **P0 — build 15** |
| MVP-16 | Digital ticket and booking history | Show reference, train, passengers (one per seat), seats, total paid, and statuses; list own bookings. | Passenger | MVP-14 | **P0 - build 16** |
| MVP-17 | SMTP confirmation email | Send reference, train details, passengers with assigned seats, and total paid after confirmation. | Passenger | MVP-14 | **P0 - build 17** |
| MVP-18 | Operator/Admin read-only views | Operator sees all bookings; Admin also sees users and exceptions. | Operator, Admin | MVP-14 | **P0 — build 18** |
| MVP-19 | Error handling and tests | Consistent API errors, basic tests, manual checklist, responsive polish. | Developer, All | MVP-01–MVP-18 | **P0 — build 19** |
| MVP-20 | Vercel deployment | Deploy the Next.js frontend and Express TypeScript API in one Vercel project with Atlas, SSLCommerz sandbox, SMTP, and CORS configured. | Developer, All | MVP-19 | **P0 — build 20** |

## MVP exit criteria

1. A public visitor can search trips and view seat availability without login.
2. A Passenger can register, log in, select seats, enter passenger details for each selected seat, pay via SSLCommerz sandbox, view a ticket, and see it in history.
3. A failed or cancelled sandbox payment releases seats and issues no ticket.
4. Two simultaneous requests for the same seat produce exactly one hold.
5. Expired holds are released without a background worker.
6. A Passenger cannot call Operator/Admin endpoints; an Operator cannot assign roles or manage stations/routes.
7. Public registration never creates an Operator or Admin.
8. Confirmation happens only after validated SSLCommerz IPN, never from a return URL.
9. Fare is fixed per train and never varies by route, distance, date, or passenger type.
10. Capacity is always exactly 100 and cannot be edited.
11. One confirmation email is attempted and its result recorded.
12. No staff-created bookings, cancellation, refund, card storage, or secret in source exists.

---

# 2. Version 2 — useful, not in MVP

| ID | Feature | Purpose | User | Dependencies | Priority |
| --- | --- | --- | --- | --- | --- |
| V2-01 | Search filters by departure window | Narrow results when many trips exist. | Public | MVP-07 | **P1** |
| V2-02 | PDF ticket download | Portable ticket copy. | Passenger | MVP-16 | **P1** |
| V2-03 | QR token and Operator scan verification | Demo-desk ticket checking. | Passenger, Operator | MVP-16 | **P1** |
| V2-04 | Admin audit-log screen | Browse who changed what. | Admin | MVP-19 logs | **P2** |
| V2-05 | Saved passenger profiles | Reuse saved passenger details. | Passenger | MVP-10 | **P2** |
| V2-06 | Availability cache | Reduce database reads on public search. | Public, System | MVP-08 | **P2** |
| V2-07 | Rate limiting | Protect auth and booking endpoints. | System | MVP-04 | **P2** |

None of these may be started before MVP sign-off.

---

# 3. Future scope — advanced, requires new approval

| ID | Feature | Purpose | User | Dependencies | Priority |
| --- | --- | --- | --- | --- | --- |
| FUT-01 | Seat classes and separate inventories | Model multiple accommodation types. | Passenger, Operator | Data model redesign | **P3** |
| FUT-02 | Segment-based reuse | Allow one seat on non-overlapping portions of a trip. | Passenger | Inventory redesign | **P3** |
| FUT-03 | Cancellation and refunds | Let passengers cancel under a policy. | Passenger, Admin | Refund flow | **P3** |
| FUT-04 | Waitlist and RAC | Fill released seats automatically. | Passenger | FUT-03 | **P3** |
| FUT-05 | Quotas | Separate sales channels. | Passenger, Admin | Inventory redesign | **P3** |
| FUT-06 | Live train tracking | Show real running status. | Passenger | External feed | **P3** |
| FUT-07 | Mobile app | Native phone experience. | Passenger | Stable API | **P3** |
| FUT-08 | Advanced analytics | Revenue and demand reports. | Admin | Data warehouse | **P3** |
| FUT-09 | External railway integration | Connect to official systems. | All | Legal/API access | **P3** |
| FUT-10 | Group booking enhancements beyond one-per-seat | Support additional group-booking features (e.g., saved passenger sets, mixed contact rules). | Passenger | Booking model redesign | **P3** |
| FUT-11 | Staff-assisted booking creation | Let staff book at a counter. | Operator, Admin | RBAC/payment redesign | **P3** |

---

# 4. Users and scale

| User | Needs | MVP access | Scale assumption |
| --- | --- | --- | --- |
| Public visitor | Browse trips and seat availability. | Read-only search/seat view. | Up to 20 concurrent search users. |
| Passenger | Hold seats, pay, view ticket/history. | Full booking flow. | Demo users only. |
| Operator | Manage trains/schedules/trips/fares; view bookings. | Read bookings, write catalogue. | 1 demo Operator. |
| Admin | Manage all catalogue and users; view exceptions. | Full system access except booking/cancelling. | 1 seeded Admin. |
| System | Release expired holds; validate payments. | Lazy cleanup and IPN processing. | No always-on worker. |
| Developer | Seed, test, deploy. | Local admin and logs. | One person. |

## Scale targets

| Dimension | Target |
| --- | --- |
| Stations | 20 |
| Routes | 5 |
| Trains | 10 |
| Scheduled trips | 30 |
| Seats per trip | Exactly 100 |
| Named passengers per booking | One per selected seat |
| Demo users | 3 roles |
| Search response | ≤ 2 seconds |
| Hold commit | ≤ 1 second |
| Infrastructure | Vercel Functions + Atlas M0 + SSLCommerz sandbox + SMTP |
| Currency / country | BDT / Bangladesh |
| Time zone | `Asia/Dhaka` |

---

# 5. Team context

| Aspect | Plan |
| --- | --- |
| Team size | One beginner developer; optional weekly mentor review. |
| Time budget | 10–12 hours/week for about 12 weeks. |
| Stack | Next.js (`web/`, JavaScript or TypeScript decision pending), Express.js with TypeScript (`api/`), MongoDB Atlas, Better Auth, SSLCommerz sandbox, Nodemailer with SMTP, Tailwind, Shadcn UI, single Vercel project. |
| Skill assumption | Comfortable with HTTP APIs and JavaScript/TypeScript; learning MongoDB and Better Auth. |
| Working style | One vertical slice at a time: auth → catalogue → public search → seats → hold → payment → ticket → email → deploy. |
| Decision rule | Changes to stack, roles, payment mode, fare model, or inventory model require a documented scope change. |
| Review focus | Domain correctness, RBAC safety, IPN validation trust boundary, and secrets. |

---

# 6. Integrations

| Integration | Type | Purpose | MVP? |
| --- | --- | --- | --- |
| MongoDB Atlas M0 | Database | Store auth, catalogue, trips, seats, holds, bookings, payments. | Yes |
| Better Auth + MongoDB adapter | Auth library | Registration, login, sessions, roles, JWT, JWKS. | Yes |
| SSLCommerz sandbox | Real gateway, test environment | Hosted checkout, IPN, Order Validation API. | Yes |
| SMTP via environment variables | Email | Booking confirmation after validation. | Yes |
| Vercel Functions | Hosting | Next.js app + Express TypeScript Functions under `/api` in one Vercel project. | Yes |
| Tailwind CSS | Styling | Layout and responsive design. | Yes |
| Shadcn UI components | UI primitives | Buttons, cards, inputs, selects, tables, badges. | Yes |
| Live SSLCommerz store credentials | External | Real money. | No |
| SMS/push | External | Notifications. | No |
| Redis/cache/queue | Infrastructure | Scaling. | No |
| Train data feed | External | Real tracking. | No |

---

# 7. Development and compliance

| Practice | Purpose | Priority |
| --- | --- | --- |
| Definition of Done per feature | Implemented, tested, documented, demoable. | P0 |
| `.env.example` committed; real `.env` ignored | Prevent secrets in source. | P0 |
| Server-side role checks | Prevent privilege escalation. | P0 |
| Better Auth handles passwords | Avoid custom crypto mistakes. | P0 |
| Atomic seat updates + unique index | Prevent double booking without transactions. | P0 |
| IPN validation via Order Validation API | Never trust return URLs. | P0 |
| `val_id` deduplication | Avoid duplicate confirmation/email. | P0 |
| Amount/tran_id/currency match | Prevent forged or mismatched payment. | P0 |
| Minimal personal data | Booking contact details and passenger details per seat (name, age, gender, optional ID type + last 4 digits only). | P0 |
| No card fields in app | SSLCommerz hosts the payment form. | P0 |
| Fictional-data banner and README note | Avoid implying real tickets. | P0 |
| State-change logs | Reconstruct actor, action, entity, time. | P0 |
| Automated core tests | Prove risky rules. | P0 |
| Manual deployment checklist | Verify URLs, CORS, IPN, SMTP. | P0 |
| Lint and format | Keep beginner code readable. | P1 |
| CI on pull requests | Run tests before merge. | P1 |

## Compliance boundaries

- Not affiliated with Bangladesh Railway.
- No official logos, ticket designs, or claims of validity.
- No real national ID numbers or full payment details.
- SSLCommerz must remain in sandbox mode during development and demo.
- No real money is charged or settled.

---

# 8. Domain rules carried into the plan

| Rule | Purpose | Test checkpoint |
| --- | --- | --- |
| Public search | Browsing is harmless and useful. | Anonymous search returns trips. |
| Login to book | Ownership and payment need an account. | Anonymous hold returns `401`. |
| 100 seats per trip | Simple, inspectable inventory. | New trip has seats 1–100. |
| Seat status belongs to trip | Same train on different dates is independent. | Two trips have different availability. |
| Fixed fare per train | Simple pricing for a beginner demo. | No fare variation exists. |
| No classes/segments | Keeps beginner scope manageable. | No class field or overlap logic exists. |
| Atomic available→held | Prevent double booking. | Last-seat concurrency test. |
| All-or-none hold | Avoid partial reservation. | 2 of 3 available → 0 held. |
| 10-minute server hold | Limit abandoned inventory. | Browser clock change does not extend. |
| Hold-ID-scoped release | Stale cleanup cannot steal seats. | Delayed cleanup test. |
| Lazy cleanup | Works on Vercel without worker. | Expired hold released on next API call. |
| One passenger per selected seat | Each seat has an assigned passenger. | Ticket/email show each passenger with assigned seat. |
| Buyer may differ from passenger | Passenger can buy for someone else. | Buyer id and passenger name stored separately. |
| IPN + validation confirmation | Backend controls truth. | Return URL alone does not confirm. |
| Separate statuses | Explain pending/failed cases. | `pending/pending`, `confirmed/succeeded`. |
| Reference after success | No ticket for unpaid booking. | Failed booking has no reference. |
| Email after success | User gets proof. | Failed booking sends no email. |
| No staff booking writes | Staff only view. | No staff create/amend API or UI. |
| No cancel/refund | Agreed MVP boundary. | No endpoints or UI. |

---

# 9. Timeline

One beginner developer at 10–12 hours/week.

| Week | Focus | Features | Deliverable | Exit criteria |
| --- | --- | --- | --- | --- |
| 0 | Setup and docs | MVP-01, MVP-02 | Repo, docs, env template, Atlas connection, seed script, banner | App starts; seed data visible. |
| 1 | Auth foundation | MVP-03, MVP-04 | Better Auth, Mongo adapter, admin/JWT plugins, role guards | 3 roles work; public signup is Passenger only. |
| 2 | Catalogue part 1 | MVP-05 | Station/route admin screens and API | Admin can create a valid route. |
| 3 | Catalogue part 2 | MVP-06 | Train with fixed fare, schedule, trip generation, 100 seats | Generated trip has 100 seats and copied fare. |
| 4 | Public search and availability | MVP-07, MVP-08 | Public search results and seat API | Anonymous search works; trip-specific availability correct. |
| 5 | Seat UI and hold | MVP-09–MVP-12 | 10×10 grid, named passenger form, hold, lazy expiry | Concurrency and expiry tests pass. |
| 6 | SSLCommerz payment | MVP-13–MVP-15 | Sandbox session, IPN, validation, failure handling | Sandbox success confirms; failed/cancelled releases seats. |
| 7 | Ticket and email | MVP-16, MVP-17 | Ticket, history, SMTP confirmation | Reference, ticket, and email all correct. |
| 8 | Staff views | MVP-18 | Operator/Admin read-only booking views | Role boundaries pass; no staff booking writes. |
| 9 | Hardening | MVP-19 | Tests, error format, responsive polish | All MVP exit criteria except deploy pass. |
| 10 | Deployment | MVP-20 | Vercel, Atlas, SSLCommerz IPN, SMTP, CORS | Deployed URL works end to end. |
| 11 | Buffer | MVP-20 | Bug fixes, README, demo script | New developer can follow README. |

**Full-time compression:** Weeks 1–3 can become one week, Weeks 4–6 one week, and Weeks 7–10 two weeks. Do not skip Week 5 concurrency tests or Week 6 IPN validation.

---

# 10. Repository preferences

| Preference | Recommendation | Purpose |
| --- | --- | --- |
| Layout | One monorepo: `web`, `api`, `docs`, `db/seed`, `tests` | One place to find everything. |
| Package management | One npm workspace if comfortable; otherwise two simple `package.json` files | Avoid premature tooling. |
| Branching | `main` stable; short `feature/...` branches | Keep demo recoverable. |
| Commits | Conventional-style messages: `feat: add seat grid`, `fix: hold expiry` | Scannable history. |
| Config | `.env.example` committed, real `.env` ignored | Secrets stay out of Git. |
| Database changes | Seed script plus documented index creation; no migration framework | MongoDB adapter creates its own indexes. |
| Tests | Colocate domain tests; keep end-to-end tests to core flows | Fast feedback. |
| CI | Lint and tests on pull requests once basics work | Catch regressions. |
| Deployment | One Vercel project; no separate static host, Docker, or Kubernetes | Match agreed architecture. |
| Docs | Update `docs/02` and `docs/03` whenever scope changes | Keep plan trustworthy. |

---

## Final scope statement

**MVP success means:** an Admin seeds a fictional network with fixed train fares, a public visitor can search, a Passenger books one named person onto selected seats on a dated trip through SSLCommerz sandbox, the backend alone confirms from a validated IPN, the Passenger receives a digital ticket and email, and no seat is ever double-booked — with staff booking writes, cancellation, refunds, classes, and advanced railway realism deliberately absent.
