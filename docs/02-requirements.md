# Software Requirements Specification (SRS) â€” Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 3.0 â€” final MVP scope with SSLCommerz |
| Date | 28 November 2026 |
| Status | Authoritative planning document |
| Supersedes | Version 2.0, which used Stripe test mode, per-trip fare entry, and login-required search |
| Based on | `docs/01-project-research.md` final-scope override |
| Project type | Independent educational full-stack application |
| Scope note | **Fictional railway data. Not affiliated with Bangladesh Railway. The app does not issue real railway tickets.** |

## Conventions

- **Shall** means a mandatory MVP requirement. Every requirement has an Acceptance statement so it can be tested.
- All requirements in this SRS are **Essential [E]** because the agreed scope contains no optional in-app features.
- Requirement IDs: `FR` functional, `NFR` non-functional, `BR` business rule, `ERR-###` error/edge-case scenario, `ASC` assumption, `LIM` limitation.
- API error codes use the unprefixed values listed in `docs/06-api-documentation.md`; scenario IDs such as `ERR-001` are not API codes.
- Reference dataset for measurable tests: 20 stations, 10 trains, 30 scheduled trips, 100 seats per trip, 3 demo users (1 Passenger, 1 Operator, 1 Admin).
- All times are stored as UTC and displayed in `Asia/Dhaka` (UTC+6, no daylight saving time). â€œBD timeâ€ always means `Asia/Dhaka`.
- Money is stored as integer Bangladeshi taka (BDT). SSLCommerz receives amounts as two-decimal BDT strings such as `620.00`. No decimal fractions are stored internally.

---

## 1. Project overview and objectives

### 1.1 Overview

The system is a responsive web application for a fictional railway network. A public visitor can search trips by origin, destination, and journey date and view trip-specific seat availability. To book, the visitor registers or logs in as a Passenger, selects one or more numbered seats, enters the name and contact details of the person travelling, completes payment through the **SSLCommerz sandbox** hosted page, and receives a booking reference, digital ticket, booking history entry, and confirmation email.

An Operator manages trains, schedules, generated trips, and the fixed fare on each train; the Operator can also view bookings read-only. An Admin manages stations, routes, users and roles, has full visibility of bookings and exceptions, and can do everything an Operator can do. No staff member can manually create or amend a booking.

The application models only the information side of rail travel. It does not control trains, issue real tickets, move real money, or process refunds.

### 1.2 Objectives

| ID | Objective | Measurable target |
| --- | --- | --- |
| OBJ-1 | Let anyone find valid trips without logging in. | Public search returns only trips whose route contains origin before destination and whose journey date matches the trip date. |
| OBJ-2 | Show honest, trip-specific seat availability. | A trip always exposes exactly 100 seats with a visible status. |
| OBJ-3 | Prevent double booking. | Two simultaneous requests for the same seat result in exactly one successful hold. |
| OBJ-4 | Keep payment authority on the backend. | A booking becomes confirmed only after an SSLCommerz IPN is validated with the Order Validation API and the amount/tran_id match. |
| OBJ-5 | Keep roles safe. | Public registration can never create an Operator or Admin; only an Admin can change roles. |
| OBJ-6 | Provide a digital ticket and email proof. | Every confirmed booking has one unique reference, one ticket view, one history entry, and one confirmation email attempt logged. |
| OBJ-7 | Stay beginner-maintainable. | One React app, one Express API, one MongoDB Atlas database, no queues, no microservices, no transactions. |

---

## 2. Problem statement

A naive booking app can fail in ways that are invisible until real users arrive:

- It hides search behind login even though browsing is harmless.
- It treats availability as a property of a train instead of a scheduled trip.
- It lets the browser say â€œpayment succeeded,â€ allowing a ticket to be issued without server validation.
- It checks a seat and then writes the booking in two separate steps, allowing two passengers to take the last seat.
- It trusts role fields sent by the browser, allowing public users to become admins.
- It stores card details or too much personal information.
- It leaves held seats occupied forever when a user abandons checkout.

This SRS defines a deliberately small system that solves those problems with one simple inventory model: **100 numbered seats per scheduled trip**, a **fixed fare per train**, and a short server-controlled hold confirmed only by validated SSLCommerz IPN data.

---

## 3. Functional requirements

### 3.1 Authentication, roles, and access control

| ID | Requirement and acceptance |
| --- | --- |
| FR-001 [E] | The system shall use Better Auth, with the MongoDB adapter, for registration, login, logout, and session handling. **Acceptance:** A new user can register, log in, and view a protected booking page without any custom password code. |
| FR-002 [E] | The system shall expose Better Auth at the Express catch-all route `/api/auth/*`. **Acceptance:** Sign-up, sign-in, sign-out, session, token, and JWKS endpoints respond under `/api/auth/`. |
| FR-003 [E] | Better Auth shall use email/password authentication. **Acceptance:** A user cannot register without an email and password, and passwords are stored only by Better Auth. |
| FR-004 [E] | Public registration shall always create a user with the `passenger` role. **Acceptance:** A sign-up request containing `role: "admin"` or `role: "operator"` still results in a Passenger account. |
| FR-005 [E] | The system shall use the Better Auth admin plugin for user listing and role changes. **Acceptance:** Only a user whose verified session has the `admin` role can change another user's role. |
| FR-006 [E] | The system shall define exactly three roles: `passenger`, `operator`, and `admin`. **Acceptance:** No fourth role is accepted by any API. |
| FR-007 [E] | The system shall never accept a role value from a client request into a protected business endpoint. **Acceptance:** A forged role field in the JSON body is ignored; authorization comes only from the verified session/JWT. |
| FR-008 [E] | The system shall use the Better Auth JWT plugin to issue a signed token retrievable by the React client. **Acceptance:** The client can obtain a JWT and the API can verify it against Better Auth's JWKS endpoint. |
| FR-009 [E] | The React client shall send the JWT as `Authorization: Bearer <token>` on protected custom REST endpoints. **Acceptance:** A hold/checkout/history request without a valid token receives `401 Unauthorized`. |
| FR-010 [E] | The Express API shall verify JWT signature, issuer, audience, and expiry before handling a protected request. **Acceptance:** An expired or altered token is rejected. |
| FR-011 [E] | The system shall enforce role checks on the server for every protected endpoint. **Acceptance:** A Passenger calling an Operator or Admin endpoint receives `403 Forbidden`. |
| FR-012 [E] | The first Admin shall be created with the Better Auth CLI/admin process, not through public registration. **Acceptance:** The demo database contains exactly one seeded Admin created out of band. |

### 3.2 Public search and read-only availability

| ID | Requirement and acceptance |
| --- | --- |
| FR-020 [E] | Trip search shall be public. **Acceptance:** A visitor who is not logged in can submit origin, destination, and date and see matching trips. |
| FR-021 [E] | Seat availability shall be publicly viewable but read-only. **Acceptance:** A visitor can view the 100-seat grid; the Hold button requires login. |
| FR-022 [E] | The system shall let a logged-in Passenger hold seats and book. **Acceptance:** An anonymous hold attempt returns `401` and no seat changes. |
| FR-023 [E] | Search shall reject same origin/destination, unknown station, or malformed date. **Acceptance:** The matching error from `ERR-001` to `ERR-003` is returned. |
| FR-024 [E] | Search results shall show train number, train name, departure time, arrival time, origin, destination, journey date, fixed train fare, and available-seat count. **Acceptance:** An arrival after midnight is labelled `+1 day` in BD time. |
| FR-025 [E] | Availability shall be computed from the 100 seat documents of the specific trip. **Acceptance:** Two trips of the same train on different dates can have different availability counts. |
| FR-026 [E] | The system shall expose `GET /api/trips/:tripId/seats` publicly. **Acceptance:** The response always contains exactly 100 seat entries. |
| FR-027 [E] | Lazy hold cleanup shall run before returning availability. **Acceptance:** A hold whose expiry time has passed is released before the seat count is calculated. |

### 3.3 Catalogue, schedule, trips, and fares

| ID | Requirement and acceptance |
| --- | --- |
| FR-030 [E] | Admin shall create and edit stations with a unique code, name, and city. **Acceptance:** A duplicate station code is rejected with `DUPLICATE_STATION`. |
| FR-031 [E] | Admin shall create routes as an ordered list of at least two distinct stations. **Acceptance:** A route with repeated stations or fewer than two stops is rejected. |
| FR-032 [E] | Operator or Admin shall create and edit trains with a unique number, name, associated route, and **fixed fareBdt**. **Acceptance:** A duplicate train number is rejected; fare is stored on the train. |
| FR-033 [E] | Operator or Admin shall create and edit schedules with weekday rules and departure/arrival times in BD time. **Acceptance:** A train marked â€œnot Sundayâ€ produces no Sunday trip. |
| FR-034 [E] | Operator or Admin shall generate scheduled trips from a schedule for a chosen date range. **Acceptance:** Each generated trip stores its own journey date and a snapshot of the train's current fixed fare. |
| FR-035 [E] | The system shall create exactly 100 seat documents for every generated trip. **Acceptance:** A newly generated trip returns seat numbers 1â€“100 and no duplicates. |
| FR-036 [E] | Capacity shall be fixed at 100 and shall not be editable by any role. **Acceptance:** No API or UI field accepts a capacity value. |
| FR-037 [E] | Fare shall be fixed per train and copied to trip and booking snapshots. **Acceptance:** Fare does not vary by route, distance, date, or passenger type. |
| FR-038 [E] | Editing a train's fare shall affect only trips generated afterwards. **Acceptance:** An existing trip keeps its original `fareBdt` snapshot. |
| FR-039 [E] | Train identity shall be stored separately from scheduled trips. **Acceptance:** Editing a train name or fare does not rewrite existing trip facts. |

### 3.4 Seat selection, passenger details, hold, and booking

| ID | Requirement and acceptance |
| --- | --- |
| FR-040 [E] | The UI shall show a simple 10Ã—10 grid of seats numbered 1â€“100 for the selected trip. **Acceptance:** Seats 1â€“100 are all present and no coach layout is shown. |
| FR-041 [E] | The UI shall distinguish `available`, `held by another user`, `booked`, and `selected by me` states. **Acceptance:** A held seat cannot be selected. |
| FR-042 [E] | A logged-in Passenger shall be able to select one or more available seats. **Acceptance:** Selecting 3 seats produces a booking with 3 seat numbers. |
| FR-043 [E] | The frontend shall send only selected seat numbers to the backend; it shall never send seat statuses. **Acceptance:** A request containing `status: "booked"` is ignored. |
| FR-044 [E] | The backend shall recheck every requested seat at hold time using an atomic conditional update from `available` to `held`. **Acceptance:** Two concurrent requests for the same last seat produce one success and one `SEAT_TAKEN`. |
| FR-045 [E] | The backend shall acquire all requested seats or none. **Acceptance:** If 2 of 3 seats are available, no seat is held and `PARTIAL_SEATS` is returned. |
| FR-046 [E] | Seat numbers shall be processed in ascending order and the failed attempt shall release only its own held seats. **Acceptance:** A failed attempt leaves every seat `available`. |
| FR-047 [E] | The system shall create a hold record with owner, trip, seat numbers, creation time, expiry time, and status. **Acceptance:** Hold expiry is exactly 10 minutes after server creation time. |
| FR-048 [E] | The system shall create a pending booking linked to the hold and the logged-in account. **Acceptance:** The booking has `bookingStatus: pending_payment` and `paymentStatus: pending`. |
| FR-049 [E] | There shall be no lifetime booking limit beyond seat availability. **Acceptance:** A Passenger with 10 confirmed bookings can still book another trip if seats are available. |
| FR-050 [E] | The system shall not auto-assign seats. **Acceptance:** Every confirmed booking contains only seat numbers the Passenger selected. |
| FR-051 [E] | Every booking shall require exactly one passenger per selected seat. **Acceptance:** A hold request with missing passenger details or a seat/passenger mismatch is rejected. |
| FR-052 [E] | A Passenger may buy tickets for other people. **Acceptance:** Buyer account id and passenger assignments are stored separately; the ticket shows the entered passenger names and seat assignments. |
| FR-053 [E] | The booking form shall collect booking contact email/phone and, for each selected seat, passenger name, age, gender, and optional ID type (
id/irth_registration) plus last 4 digits only. **Acceptance:** No full ID number or date of birth field exists. |
| FR-054 [E] | Staff shall not manually create or amend bookings. **Acceptance:** No staff booking form or write endpoint exists; staff views are read-only. |

### 3.5 Temporary hold expiry

| ID | Requirement and acceptance |
| --- | --- |
| FR-055 [E] | Expired holds shall be released lazily on availability, hold creation, checkout creation, and IPN processing requests. **Acceptance:** No background worker or cron is required. |
| FR-056 [E] | Seat release shall change a seat to `available` only if its current `holdId` matches the expiring hold. **Acceptance:** A delayed release cannot free a seat owned by a newer hold. |
| FR-057 [E] | An expired hold shall be marked `expired` once. **Acceptance:** Running cleanup twice does not create a second state change. |
| FR-058 [E] | Checkout shall be refused if the hold has expired. **Acceptance:** The user sees `HOLD_EXPIRED` and is asked to select seats again. |

### 3.6 Payment with SSLCommerz sandbox

| ID | Requirement and acceptance |
| --- | --- |
| FR-060 [E] | The backend shall initiate an SSLCommerz sandbox payment session using the booking fare snapshot and currency `BDT`. **Acceptance:** SSLCommerz returns `status: SUCCESS`, `sessionkey`, and `GatewayPageURL`. |
| FR-061 [E] | The frontend shall redirect to the SSLCommerz-hosted `GatewayPageURL`; the app shall not render a card form. **Acceptance:** No card input field exists in the React app. |
| FR-062 [E] | The backend shall receive IPN POST notifications at `/api/v1/api/v1/payments/ipn`. **Acceptance:** An IPN with missing `tran_id` or `val_id` is ignored with `400`. |
| FR-063 [E] | The backend shall call the SSLCommerz Order Validation API with `val_id`, store credentials, and `format=json` before trusting any notification. **Acceptance:** A notification is accepted only when validation returns `VALID` or `VALIDATED`. |
| FR-064 [E] | The backend shall verify that validated `tran_id`, `amount`, and `currency` match the booking before confirmation. **Acceptance:** A mismatched amount or non-BDT currency is rejected and logged; no ticket is issued. |
| FR-065 [E] | The backend shall ignore duplicate validated notifications by storing `val_id` uniquely. **Acceptance:** Replaying the same notification does not create a second confirmation or email. |
| FR-066 [E] | Success, fail, and cancel callbacks/return URLs shall never confirm a booking from callback data alone. The backend `/api/v1/api/v1/payments/success` callback may trigger confirmation only after SSLCommerz Order Validation API returns `VALID`/`VALIDATED` and validated fields match (same idempotent service as IPN fallback). **Acceptance:** An unvalidated/tampered success callback does not confirm booking; frontend shows authoritative non-success state when validation fails or remains pending. |
| FR-067 [E] | The system shall support successful, failed, cancelled, and expired sandbox outcomes using SSLCommerz status values `VALID`, `FAILED`, `CANCELLED`, `UNATTEMPTED`, and `EXPIRED`. **Acceptance:** Only `VALID`/`VALIDATED` confirms; other statuses release seats and mark booking failed/expired. |
| FR-068 [E] | The system shall maintain separate `bookingStatus` and `paymentStatus` fields. **Acceptance:** A pending booking is `pending_payment/pending`; a confirmed booking is `confirmed/succeeded`. |
| FR-069 [E] | A validated success arriving after hold expiry shall not confirm the booking. **Acceptance:** The booking remains `expired`, payment becomes `succeeded_unfulfilled`, and an Admin-visible exception flag is set. |
| FR-070 [E] | The system shall not process refunds. **Acceptance:** No refund endpoint, refund collection, or refund status exists in the MVP. |
| FR-071 [E] | On payment failure, cancellation, or checkout expiry, the backend shall release seats and mark the booking `failed`, `cancelled`, or `expired`. **Acceptance:** Availability returns to its pre-hold count. |
| FR-072 [E] | SSLCommerz shall always be in sandbox mode. **Acceptance:** No live store id, live password, or `securepay.sslcommerz.com` endpoint is used. |

### 3.7 Booking reference, digital ticket, history, and email

| ID | Requirement and acceptance |
| --- | --- |
| FR-080 [E] | The backend shall generate a unique uppercase alphanumeric booking reference only after validated payment. **Acceptance:** Every confirmed booking has one reference and no duplicate exists. |
| FR-081 [E] | The digital ticket shall show reference, status, train number/name, BD journey date and times, origin, destination, contact details, passengers (one per seat with name/age/gender and optional ID info), seat numbers, fare, total paid, and payment status. **Acceptance:** All fields are present immediately after confirmation. |
| FR-082 [E] | Passenger history shall show booking reference, train details, passengers/seats, total paid, and confirmation status, newest first. **Acceptance:** A Passenger sees only their own bookings. |
| FR-083 [E] | A Passenger shall not open another user's booking by guessing a reference. **Acceptance:** The request returns `404 NOT_FOUND`. |
| FR-084 [E] | Operator and Admin shall view bookings read-only, with an optional trip filter; Admin also sees exceptions. **Acceptance:** Neither role can edit, create, cancel, or refund a booking. |
| FR-085 [E] | After confirmation, the backend shall send one email via SMTP using credentials from environment variables. **Acceptance:** The email contains reference, train details, passengers with assigned seats, seat numbers, and total paid. |
| FR-086 [E] | The email attempt result shall be recorded on the booking. **Acceptance:** `emailStatus` is `sent` or `failed`; booking status remains `confirmed` if email fails. |
| FR-087 [E] | Each booking email shall list all passengers for the booking, one per selected seat. **Acceptance:** The email shows each passenger with their assigned seat number. |
| FR-088 [E] | The UI shall show a persistent fictional-data banner. **Acceptance:** The banner is visible on public and authenticated pages. |

### 3.8 Error handling and testing

| ID | Requirement and acceptance |
| --- | --- |
| FR-090 [E] | All custom API errors shall use `{ error: { code, message } }`. **Acceptance:** Every 4xx/5xx response from custom endpoints follows the shape. |
| FR-091 [E] | The API shall return `401` for missing/invalid auth and `403` for insufficient role. **Acceptance:** Anonymous, Passenger, Operator, and Admin requests to an Admin endpoint return `401`, `403`, `403`, and `200` respectively. |
| FR-092 [E] | Automated tests shall cover registration role safety, role enforcement, public search, 100-seat creation, atomic hold, partial-hold rollback, lazy expiry, IPN validation failure, duplicate notification, amount mismatch, and confirmation. **Acceptance:** All listed tests pass before release. |
| FR-093 [E] | A manual test checklist shall cover SSLCommerz sandbox success, failure/cancel, expiry, email delivery, and deployment URLs. **Acceptance:** Each checklist item is signed off. |

---

## 4. Non-functional requirements

| ID | Requirement and acceptance |
| --- | --- |
| NFR-001 [E] | No two users shall ever hold or book the same seat on the same trip. **Acceptance:** A concurrent last-seat test produces exactly one success; the unique index on `{tripId, seatNumber}` also prevents duplicates. |
| NFR-002 [E] | Public search shall respond within 2 seconds on the reference dataset with 20 concurrent users. **Acceptance:** Measured locally and on Vercel preview. |
| NFR-003 [E] | A single-seat hold shall commit within 1 second excluding gateway redirect time. **Acceptance:** Measured with the reference dataset. |
| NFR-004 [E] | All timestamp decisions shall use the server clock. **Acceptance:** Changing the browser clock does not extend a hold. |
| NFR-005 [E] | Passwords shall be handled only by Better Auth. **Acceptance:** Database inspection shows no plaintext password field. |
| NFR-006 [E] | JWT verification shall use Better Auth JWKS and configured issuer/audience. **Acceptance:** Tokens from another app are rejected. |
| NFR-007 [E] | No card number, CVV, bank detail, or payment credential shall be collected or stored by the app. **Acceptance:** No such field exists in the database or React forms. |
| NFR-008 [E] | Personal data shall be limited to account name/email, booking contact email/phone, and each passenger's name, age, gender, optional ID type, and optional last 4 ID digits. **Acceptance:** No full ID number or date of birth is stored. |
| NFR-009 [E] | Secrets shall be supplied only through environment variables. **Acceptance:** A repository scan finds no real key, password, store password, or connection string. |
| NFR-010 [E] | The app shall work at 1366Ã—768 desktop and 375 px mobile widths without horizontal scrolling. **Acceptance:** Manual check on both widths. |
| NFR-011 [E] | The backend shall be deployed as a Vercel Function-compatible Express app. **Acceptance:** `/api/health` and `/api/auth/ok` respond on the deployed URL. |
| NFR-012 [E] | CORS shall allow only the configured frontend origin and credentials. **Acceptance:** A request from an unapproved origin is rejected. |
| NFR-013 [E] | The system shall use MongoDB Atlas M0 with single-document atomic updates and no multi-document transactions. **Acceptance:** The app runs on M0 and no transaction/session calls exist. |
| NFR-014 [E] | The app shall remain understandable to a beginner: one frontend, one backend, one database, no queue, no cache, no microservice. **Acceptance:** Architecture review confirms no extra service. |
| NFR-015 [E] | State-changing requests shall be logged with actor, action, entity, and timestamp. **Acceptance:** Register, role change, hold, validation success, expiry, and email each produce a log line. |
| NFR-016 [E] | All displayed train times and journey dates shall use BD time. **Acceptance:** A trip stored at `10:30Z` displays as `16:30` in `Asia/Dhaka`. |

---

## 5. User roles and permissions

| Capability | Public | Passenger | Operator | Admin |
| --- | --- | --- | --- | --- |
| Search trips | Yes | Yes | Yes | Yes |
| View seat availability | Yes | Yes | Yes | Yes |
| Hold/book/checkout | No | Yes | No | No |
| View own tickets/history | No | Yes | No | No |
| View all bookings (read-only) | No | No | Yes | Yes |
| Manage trains, schedules, trips, fares | No | No | Yes | Yes |
| Manage stations and routes | No | No | No | Yes |
| Manage users and assign roles | No | No | No | Yes |
| View late-payment exceptions | No | No | No | Yes |
| Manually create/amend booking | No | No | No | No |
| Cancel ticket / request refund | No | No | No | No |

---

## 6. Assumptions and limitations

### 6.1 Assumptions

| ID | Assumption |
| --- | --- |
| ASC-01 | One beginner developer works part-time with optional weekly review. |
| ASC-02 | The app is web-only and responsive; no mobile app is planned. |
| ASC-03 | SSLCommerz account is in sandbox mode; no live store credential is ever used. |
| ASC-04 | Hold duration is 10 minutes, long enough for the hosted sandbox checkout flow. |
| ASC-05 | A selected seat is occupied for the whole scheduled trip, even if the passenger boards later or alights early. |
| ASC-06 | Fare is fixed per train and does not vary by route, distance, date, or passenger type. |
| ASC-07 | Operator views all bookings read-only; per-operator territories are excluded. |
| ASC-08 | Email delivery uses SMTP credentials from environment variables; local development may use a test inbox. |
| ASC-09 | Better Auth's normal session cookie remains primary; the JWT plugin supplies tokens for Express API calls. |
| ASC-10 | Atlas M0 does not support multi-document transactions, so seat safety uses atomic single-document updates. |
| ASC-11 | One booking contains one passenger per selected seat; the logged-in buyer may be a different person from the passengers. |
| ASC-12 | Country context is Bangladesh: BDT currency, English UI copy, and `Asia/Dhaka` train times. |

### 6.2 Limitations

| ID | Limitation |
| --- | --- |
| LIM-01 | No cancellation, refund, waitlist, RAC, quota, or seat class. |
| LIM-02 | No automatic seat assignment and no coach/seat layout beyond 1â€“100. |
| LIM-03 | No real railway data, official branding, or real ticket validity. |
| LIM-04 | No real money is moved; SSLCommerz is always in sandbox mode. |
| LIM-05 | No real-time train tracking, delays, chart preparation, or station scanning. |
| LIM-06 | No always-on expiry worker; holds are cleaned lazily. |
| LIM-07 | No advanced analytics, reporting, or admin audit UI. |
| LIM-08 | No native mobile application. |
| LIM-09 | No refund handling for late validated payment; such cases are flagged for Admin review only. |
| LIM-10 | Staff cannot manually create or amend bookings. |

---

## 7. Business rules

| ID | Rule and acceptance |
| --- | --- |
| BR-001 | Each scheduled trip has exactly 100 seats numbered 1â€“100. **Acceptance:** Generated trip has 100 seat documents. |
| BR-002 | Seat status is one of `available`, `held`, or `booked`. **Acceptance:** No fourth status exists. |
| BR-003 | Availability belongs to a trip, not to a train. **Acceptance:** Same train on two dates has independent seat statuses. |
| BR-004 | A seat held or booked for a trip is unavailable for the whole trip. **Acceptance:** No segment-based reuse is performed. |
| BR-005 | There is no lifetime booking limit; availability is the only limit. **Acceptance:** Repeated bookings are allowed while seats remain. |
| BR-006 | A hold lasts 10 minutes from server creation time. **Acceptance:** Browser time changes do not alter expiry. |
| BR-007 | All chosen seats must be acquired in one attempt or none. **Acceptance:** No partial hold remains after a failed attempt. |
| BR-008 | Seat numbers are processed ascending to reduce conflicting writes. â€œRollbackâ€ means compensating release by `holdId`, not a database transaction. **Acceptance:** Concurrency test passes with two overlapping requests. |
| BR-009 | Seat release is scoped to the matching `holdId`. **Acceptance:** Stale cleanup cannot release a newer hold's seat. |
| BR-010 | Booking and payment statuses are independent fields. **Acceptance:** Pending booking is `pending_payment/pending`. |
| BR-011 | Confirmation requires SSLCommerz Order Validation API validation with `VALID`/`VALIDATED`, matching `tran_id`, matching BDT amount, and `val_id` recorded. Confirmation may be triggered by `/api/v1/api/v1/payments/success` callback or `/api/v1/api/v1/payments/ipn` fallback using the same idempotent service. **Acceptance:** Unvalidated callback/redirect data alone never confirms. |
| BR-012 | `val_id` is stored uniquely to make IPN/success-callback processing idempotent. **Acceptance:** Replayed notification/callback creates no duplicate work, and simultaneous `/success` + `/ipn` cannot double-confirm or allocate seats twice. |
| BR-013 | Booking reference is generated only on confirmation. **Acceptance:** Failed/expired bookings have no reference. |
| BR-014 | Public registration always assigns `passenger`. **Acceptance:** Role fields in signup input are ignored. |
| BR-015 | Only an Admin can call role-change endpoints. **Acceptance:** Operator and Passenger attempts return `403`. |
| BR-016 | Confirmed tickets and bookings cannot be cancelled, amended, or refunded in the app. **Acceptance:** No such UI or API exists. |
| BR-017 | All demo data is fictional and labelled as such. **Acceptance:** Banner and README state this. |
| BR-018 | Email is sent only after confirmation. **Acceptance:** Failed, cancelled, or expired bookings send no email. |
| BR-019 | Fare is fixed per train and snapshotted to trip and booking. **Acceptance:** No fare variation by route, distance, date, or passenger type exists. |
| BR-020 | Capacity is always 100 per trip and cannot be edited. **Acceptance:** No capacity field exists. |
| BR-021 | One booking has one passenger per selected seat; passengers may differ from the buyer account. **Acceptance:** Ticket and email show each passenger with the assigned seat. |
| BR-022 | Search and seat viewing are public; booking actions require login. **Acceptance:** Anonymous hold returns `401`. |

---

## 8. Error scenarios and edge cases

| ID | Scenario | Trigger | Expected response |
| --- | --- | --- | --- |
| ERR-001 | Same origin and destination | Search form has identical stations | `SAME_STATION`; no results. |
| ERR-002 | Unknown station | Station not in catalogue | `UNKNOWN_STATION`; no results. |
| ERR-003 | Bad journey date | Missing or malformed date | `INVALID_DATE`; no results. |
| ERR-004 | No trip on date | Date does not match generated trips | Empty results with â€œNo trips found for this date.â€ |
| ERR-005 | Midnight arrival | Arrival after 00:00 BD time | Display `+1 day`; store absolute date-time. |
| ERR-006 | Hold expiry while choosing | Passenger waits beyond 10 minutes | `HOLD_EXPIRED`; ask to reselect seats. |
| ERR-007 | Seat taken by another user | Atomic update returns zero matches | `SEAT_TAKEN`; ask to choose again. |
| ERR-008 | Partial seat conflict | Some requested seats unavailable | `PARTIAL_SEATS`; roll back all held seats. |
| ERR-009 | Duplicate notification | Same `val_id` replayed by SSLCommerz | `200 OK`; no second confirmation or email. |
| ERR-010 | Failed validation | Validation API returns `INVALID_TRANSACTION` or wrong amount/tran_id/currency | `400 PAYMENT_NOT_VALIDATED`; no state change. |
| ERR-011 | Sandbox payment failed | IPN status `FAILED` | Booking `failed`; seats released. |
| ERR-012 | Payment cancelled | IPN status `CANCELLED` or cancel return URL | Booking `cancelled`; seats released at IPN validation. |
| ERR-013 | Late validated success | Valid IPN arrives after hold expiry | Booking `expired`; payment `succeeded_unfulfilled`; exception flag set. |
| ERR-014 | Email failure | SMTP unavailable | Booking still `confirmed`; `emailStatus: failed`; error logged. |
| ERR-015 | Unauthorized API call | No/invalid JWT on protected endpoint | `401 UNAUTHORIZED`. |
| ERR-016 | Forbidden role | Passenger calls Admin endpoint | `403 FORBIDDEN`. |
| ERR-017 | Forged role in body | Signup includes `role: "admin"` | Account created as `passenger`. |
| ERR-018 | Duplicate station code | Admin reuses code | `DUPLICATE_STATION`. |
| ERR-019 | Duplicate train number | Operator reuses number | `DUPLICATE_TRAIN`. |
| ERR-020 | Seat count not 100 | Generation interrupted | `SEED_FAILED`; trip is not published. |
| ERR-021 | Booking ownership mismatch | User opens another user's booking | `404 NOT_FOUND`. |
| ERR-022 | Database unavailable | Atlas connection fails | `503 SERVICE_UNAVAILABLE`; generic message. |
| ERR-023 | Gateway unavailable | SSLCommerz initiation/validation call fails | `502 PAYMENT_PROVIDER_ERROR`; booking remains pending until retry/expiry. |
| ERR-024 | Vercel cold start | First request after idle | Retry-safe endpoints; no in-memory-only state. |
| ERR-025 | Anonymous booking attempt | Guest clicks Hold | `401`; public search data remains visible. |

---

## 9. MVP user flows

### 9.1 Public visitor flow

1. Open the app and see the fictional-data banner.
2. Search trips by origin, destination, and date without logging in.
3. Open a trip and view the public 10Ã—10 seat grid.
4. Click **Hold seats**; app asks the visitor to register or log in.

### 9.2 Passenger flow

1. Register with email/password; role becomes `passenger`.
2. Log in and obtain the Better Auth session plus JWT.
3. Select one or more available seats.
4. Enter passenger details (one per selected seat) and booking contact details; the account holder may be a different person.
5. Hold seats; backend atomically holds them for 10 minutes.
6. Click **Pay with SSLCommerz**; backend creates a sandbox session.
7. Complete or cancel/fail payment on the SSLCommerz-hosted page.
8. SSLCommerz sends IPN; backend validates with Order Validation API.
9. Backend confirms booking, generates reference, issues ticket, sends email.
10. Success/fail/cancel return page fetches authoritative status from backend.
11. View ticket and booking history.

### 9.3 Operator flow

1. Log in with Operator account.
2. Create/edit trains, schedules, trips, and fixed train fares.
3. Generate trips; system copies the current train fare and creates 100 seats.
4. View all bookings read-only, optionally filtered by trip.
5. Cannot manage stations/routes, assign roles, create/amend bookings, cancel, or refund.

### 9.4 Admin flow

1. Log in with Admin account created out of band.
2. Do everything an Operator can do.
3. Manage stations and routes.
4. List users and assign `operator` or `admin` roles.
5. View all bookings and late-payment exceptions.
6. Cannot create/amend bookings, cancel, or refund tickets.

---

## 10. MVP scope, exclusions, and future note

### 10.1 Included in MVP

All FR-001 to FR-093, NFR-001 to NFR-016, BR-001 to BR-022, and ERR-001 to ERR-025 are in scope.

### 10.2 Explicitly excluded

Cancellation, refunds, waitlists, RAC, seat classes, automatic seat assignment, advanced seat maps, coach layouts, partial cancellation, real-time tracking, quotas, mobile apps, advanced analytics, external railway integration, live SSLCommerz credentials, real money, staff-created bookings, and group-booking features beyond one passenger per selected seat.

### 10.3 Future work requires a new SRS change request

The planning document may list Version 2 or future ideas, but no such item may be implemented without explicit approval and a corresponding requirements update.

