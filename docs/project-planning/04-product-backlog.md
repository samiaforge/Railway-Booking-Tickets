# Stage 03 — Product Backlog

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Proposed for approval |
| Source | `docs/project-planning/03-requirement-traceability.md`; `docs/project-planning/01-use-case-specifications.md`; `docs/project-planning/02-acceptance-criteria.md` |
| Scope | Approved MVP only. No application implementation is included in this stage. |
| Payment note | All payment items use **SSLCommerz sandbox hosted checkout + backend IPN validation**. Stripe is removed. |

This backlog reuses the exact IDs defined in `03-requirement-traceability.md`:

- Epics: `EPIC-01`–`EPIC-10`
- User stories: `US-01`–`US-29`
- Tasks: `TASK-001`–`TASK-060`
- Use cases: `UC-01`–`UC-22`
- Acceptance criteria: `AC-UC-##-##`
- Test cases: `TC-UC-01`–`TC-UC-22`

No new requirement, use case, story, task, or test ID is introduced here.

---

## 1. Planning assumptions

| Topic | Decision |
| --- | --- |
| Team | One beginner full-stack developer; optional weekly mentor review. |
| Time | 10–12 h/week, planned at an 11 h/week baseline. |
| Estimate unit | Focused developer hours. Each task estimate includes its own local check but excludes waiting time for external services. |
| Estimate style | Deliberately not optimistic; high-risk tasks carry extra time and explicit buffer in `05-sprint-and-milestone-plan.md`. |
| Work types | Frontend, Backend, Database, Integration, Testing, Deployment, Planning. |
| Priority | `P0` = blocks MVP release. `P1` = required planning/handover support but not a product feature. `P2` = not used in this MVP backlog. |
| Definition of completion | Every task below states an outcome and a “done when” condition. These feed `06-definition-of-ready-done.md`. |
| Independent work | Marked where a task can be prepared with stubs/fixtures before its dependency is complete. |
| Subtasks | Used only for larger or riskier tasks. Subtask labels such as `SUB-031-A` are local checklists, not new traceability IDs. |

### 1.1 Priority definitions

| Priority | Meaning in this backlog |
| --- | --- |
| **P0** | Required for the first working MVP. All product stories `US-01`–`US-28` are P0. |
| **P1** | Planning/governance support required before implementation starts, but not a shipped product feature. `US-29` is P1. |
| **P2** | Reserved for future-version work; no P2 item is in this MVP backlog. |

---

## 2. Epic summary

| Epic | Name | Stories | Planned hours | Priority |
| --- | --- | --- | ---: | --- |
| EPIC-01 | Project Foundation | US-01, US-02 | 6.75 | P0 |
| EPIC-02 | Authentication and Role Management | US-03–US-06 | 13.25 | P0 |
| EPIC-03 | Railway Catalogue Management | US-07–US-09 | 14.00 | P0 |
| EPIC-04 | Train Search and Availability | US-10, US-11 | 6.00 | P0 |
| EPIC-05 | Seat Selection and Reservation | US-12–US-15 | 15.75 | P0 |
| EPIC-06 | Booking Management | US-16–US-19, US-21 | 17.75 | P0 |
| EPIC-07 | SSLCommerz Payment Integration | US-20, US-21 | 9.00 | P0 |
| EPIC-08 | Digital Tickets and Booking History | US-22–US-24 | 5.00 | P0 |
| EPIC-09 | Email Notifications | US-25, US-26 | 3.75 | P0 |
| EPIC-10 | Testing and Deployment | US-27–US-29 | 12.00 | P0/P1 |

> Story hours are additive across epics, but `US-21` appears in both EPIC-06 and EPIC-07 in the traceability matrix. The totals above are derived from the task assignment in Section 4 and should be read as planning totals, not as a second authoritative ID catalog. The sum of epic rows is 103.25 h because the 7.50 h for `US-21` is counted in both epics; the unique backlog total is 95.75 h.

---

## 3. User story summary

| ID | Parent epic | Use cases | Priority | Dependencies | Estimate | Sprint |
| --- | --- | --- | --- | --- | ---: | --- |
| US-01 | EPIC-01 | N/A | P0 | None | 2.25 h | S1 |
| US-02 | EPIC-01 | N/A | P0 | US-01 | 4.50 h | S1 |
| US-03 | EPIC-02 | UC-01 | P0 | US-02 | 3.00 h | S1 |
| US-04 | EPIC-02 | UC-02 | P0 | US-03 | 2.25 h | S1 |
| US-05 | EPIC-02 | UC-20 | P0 | US-04 | 2.75 h | S1 |
| US-06 | EPIC-02 | UC-02 | P0 | US-03, US-04 | 5.25 h | S1 |
| US-07 | EPIC-03 | UC-19 | P0 | US-06 | 4.75 h | S2 |
| US-08 | EPIC-03 | UC-16 | P0 | US-07 | 3.00 h | S2 |
| US-09 | EPIC-03 | UC-17 | P0 | US-07, US-08 | 6.25 h | S2 |
| US-10 | EPIC-04 | UC-03 | P0 | US-07, US-09 | 3.25 h | S2 |
| US-11 | EPIC-04 | UC-04 | P0 | US-09, US-10 | 2.75 h | S2 |
| US-12 | EPIC-05 | UC-05 | P0 | US-11 | 1.75 h | S3 |
| US-13 | EPIC-05 | UC-07 | P0 | US-04, US-11, US-12 | 5.75 h | S3 |
| US-14 | EPIC-05 | UC-06, UC-07 | P0 | US-12, US-13 | 3.75 h | S3 |
| US-15 | EPIC-05 | UC-04, UC-11 | P0 | US-13 | 4.50 h | S3 |
| US-16 | EPIC-06 | UC-08 | P0 | US-13, US-14 | 2.75 h | S3 |
| US-17 | EPIC-06 | UC-10, UC-12 | P0 | US-21 | 4.25 h | S4 |
| US-18 | EPIC-06 | UC-11 | P0 | US-21 | 1.75 h | S4 |
| US-19 | EPIC-06 | UC-21 | P0 | US-21 | 1.50 h | S4 |
| US-20 | EPIC-07 | UC-09 | P0 | US-16 | 1.50 h | S3 |
| US-21 | EPIC-07 | UC-10, UC-22 | P0 | US-16, US-20 | 7.50 h | S4 |
| US-22 | EPIC-08 | UC-12, UC-14 | P0 | US-17 | 1.50 h | S4 |
| US-23 | EPIC-08 | UC-15 | P0 | US-17 | 1.75 h | S4 |
| US-24 | EPIC-08 | UC-18 | P0 | US-17 | 1.75 h | S5 |
| US-25 | EPIC-09 | UC-13 | P0 | US-17 | 2.75 h | S5 |
| US-26 | EPIC-09 | UC-13 | P0 | US-25 | 1.00 h | S5 |
| US-27 | EPIC-10 | All | P0 | US-01–US-26 | 4.00 h | S5 |
| US-28 | EPIC-10 | All | P0 | US-27 | 6.00 h | S5 |
| US-29 | EPIC-10 | N/A | P1 | None | 2.00 h | S5 |

**Total planned task hours:** 95.75 h. See `05-sprint-and-milestone-plan.md` for capacity and buffer.

---

## 4. Detailed user stories and tasks

## EPIC-01 — Project Foundation

### US-01 — Developer project skeleton

- **Parent epic:** EPIC-01
- **Story:** As a developer, I want a predictable folder structure, an environment template, and a visible fictional-data banner, so that setup is repeatable and nobody mistakes the demo for a real railway service.
- **Related use cases:** N/A (foundation)
- **Acceptance criteria:** N/A; verified through task outcomes and sprint smoke check.
- **Priority:** P0
- **Dependencies:** None
- **Estimate:** 2.25 h total — 1.75 h build / 0.50 h local verification
- **Technical risk:** Low
- **Can start independently:** Yes. TASK-002 and TASK-003 can be prepared before backend work begins.

**Tasks**

- **TASK-001 — Create repository folder structure** (`Frontend/Backend`, 1.00 h, risk Low)
  - **Outcome:** Monorepo folders for `apps/web`, `apps/api`, `docs`, `db/seed`, and `tests` exist.
  - **Done when:** Both apps start with a simple local command and the folder layout matches `docs/03-mvp-scope.md`.
  - **Subtasks:** `SUB-001-A` create app folders; `SUB-001-B` add minimal README section for local startup.
- **TASK-002 — Create `.env.example` with placeholders** (`Backend`, 0.50 h, risk Low)
  - **Outcome:** Every variable from `docs/05-architecture.md` section 6 is listed with a placeholder only.
  - **Done when:** No real secret appears in source control and `.env` is ignored.
  - **Can start independently:** Yes.
- **TASK-003 — Render fictional-data banner** (`Frontend`, 0.75 h, risk Low)
  - **Outcome:** A persistent banner states that data and tickets are fictional.
  - **Done when:** Banner is visible on public and logged-in pages.
  - **Can start independently:** Yes.

### US-02 — Seed data and indexes

- **Parent epic:** EPIC-01
- **Story:** As a developer, I want a small fictional dataset and the required unique indexes, so that search, seat generation, and role demos work without manual data entry.
- **Related use cases:** N/A (foundation)
- **Acceptance criteria:** N/A; verified through seed counts and index checks.
- **Priority:** P0
- **Dependencies:** US-01
- **Estimate:** 4.50 h total — 3.25 h build / 1.25 h verification
- **Technical risk:** Medium — Atlas M0 has no transactions.
- **Can start independently:** Seed content can be drafted while Atlas access is being prepared.

**Tasks**

- **TASK-004 — Configure MongoDB Atlas connection** (`Backend/Database`, 1.50 h, risk Medium)
  - **Outcome:** Express connects to Atlas M0 using `MONGODB_URI`.
  - **Done when:** `/api/health` confirms database connectivity and no connection string is hard-coded.
- **TASK-005 — Create seed dataset** (`Database`, 2.00 h, risk Medium)
  - **Outcome:** 20 fictional stations, 5 routes, 10 trains with fixed fares, schedules, 30 trips, 3,000 seats, and 3 demo users exist.
  - **Done when:** Seed is repeatable or safely re-runnable and counts match `docs/08-development-timeline.md`.
  - **Subtasks:** `SUB-005-A` catalogue data; `SUB-005-B` trips and 100 seats each; `SUB-005-C` role demo users.
- **TASK-006 — Create unique indexes** (`Database`, 1.00 h, risk Medium)
  - **Outcome:** Unique indexes for station code, route name, train number, trip seat, booking reference, `tranId`, `val_id`, and hold/booking relationships exist.
  - **Done when:** Duplicate inserts are rejected in a local check.

---

## EPIC-02 — Authentication and Role Management

### US-03 — Register passenger account

- **Parent epic:** EPIC-02
- **Story:** As a Guest, I want to register with a name, email, and password, so that I can book and view my own tickets.
- **Related use cases:** UC-01
- **Acceptance criteria:** AC-UC-01-01, AC-UC-01-02, AC-UC-01-03, AC-UC-01-04
- **Priority:** P0
- **Dependencies:** US-02
- **Estimate:** 3.00 h total — 2.00 h build / 1.00 h verification
- **Technical risk:** Medium — role escalation must be impossible.
- **Can start independently:** The form can be built with a mocked API before Better Auth is wired.

**Tasks**

- **TASK-007 — Build registration form** (`Frontend`, 1.25 h, risk Low)
  - **Outcome:** Name, email, and password fields are shown; no role selector exists.
  - **Done when:** Client validation blocks empty/invalid input and submission calls the Better Auth sign-up endpoint.
- **TASK-008 — Configure Better Auth sign-up** (`Backend/Integration`, 1.75 h, risk Medium)
  - **Outcome:** Public sign-up always creates `role: passenger`, even if a `role` field is submitted.
  - **Done when:** Duplicate email and role-escalation attempts are rejected/ignored as specified in AC-UC-01-02 and AC-UC-01-03.
  - **Subtasks:** `SUB-008-A` MongoDB adapter without client/transactions; `SUB-008-B` admin plugin with default role; `SUB-008-C` sign-up test.

### US-04 — Log in and obtain role-scoped access

- **Parent epic:** EPIC-02
- **Story:** As a registered user, I want to log in and receive a JWT, so that protected APIs can identify me and my role.
- **Related use cases:** UC-02
- **Acceptance criteria:** AC-UC-02-01, AC-UC-02-02
- **Priority:** P0
- **Dependencies:** US-03
- **Estimate:** 2.25 h total — 1.50 h build / 0.75 h verification
- **Technical risk:** Medium — JWT/session relationship.
- **Can start independently:** Login UI can be built with mocked responses before JWT wiring.

**Tasks**

- **TASK-009 — Build login form** (`Frontend`, 1.25 h, risk Low)
  - **Outcome:** Email/password login and logout controls exist.
  - **Done when:** Role-appropriate navigation appears after login; invalid credentials show a clear error.
- **TASK-010 — Retrieve JWT after login** (`Frontend/Integration`, 1.00 h, risk Medium)
  - **Outcome:** React fetches the Better Auth JWT and keeps it in memory only.
  - **Done when:** Protected requests carry `Authorization: Bearer <token>` and no token is stored in `localStorage`.

### US-05 — Manage users and roles

- **Parent epic:** EPIC-02
- **Story:** As an Admin, I want to list users and change roles, so that staff access can be granted or revoked through Better Auth.
- **Related use cases:** UC-20
- **Acceptance criteria:** AC-UC-20-01–05
- **Priority:** P0
- **Dependencies:** US-04
- **Estimate:** 2.75 h total — 1.75 h build / 1.00 h verification
- **Technical risk:** Medium — invalid roles must be rejected.
- **Can start independently:** User-list table can be stubbed with fixture users.

**Tasks**

- **TASK-012 — Build Admin user list UI** (`Frontend`, 1.25 h, risk Low)
  - **Outcome:** Admin sees users and current roles with a role-change control.
  - **Done when:** Operator/Passenger navigation does not expose the page or control.
- **TASK-013 — Use Better Auth role-change API** (`Backend/Integration`, 1.50 h, risk Medium)
  - **Outcome:** Only Admin can call `setRole`; only `passenger`, `operator`, and `admin` are accepted.
  - **Done when:** Role changes persist and the next JWT contains the updated role.

### US-06 — Enforce role guards

- **Parent epic:** EPIC-02
- **Story:** As a system owner, I want every restricted capability checked on the server, so that role or ownership cannot be bypassed from the browser.
- **Related use cases:** UC-02
- **Acceptance criteria:** AC-UC-02-03, AC-UC-02-04, AC-UC-02-05; broader PERM-001–PERM-015 checks
- **Priority:** P0
- **Dependencies:** US-03, US-04
- **Estimate:** 5.25 h total — 2.75 h build / 2.50 h verification
- **Technical risk:** High — this is a release-blocking safety boundary.
- **Can start independently:** Authorization test cases can be written before all endpoints exist.

**Tasks**

- **TASK-011 — Write auth session tests** (`Testing`, 1.25 h, risk Medium)
  - **Outcome:** Tests cover login, logout, missing token, and altered JWT.
  - **Done when:** `TC-UC-02` covers AC-UC-02-01–05.
- **TASK-014 — Write role enforcement tests** (`Testing`, 1.50 h, risk High)
  - **Outcome:** Passenger calling Operator/Admin capability and Operator calling Admin capability are denied.
  - **Done when:** No restricted data is exposed in any denied response.
- **TASK-015 — Implement role middleware** (`Backend`, 1.25 h, risk High)
  - **Outcome:** Middleware resolves role from verified JWT/session, never from request body.
  - **Done when:** Every protected route uses the correct permission from PERM-001–PERM-015.
  - **Subtasks:** `SUB-015-A` verify JWT/JWKS; `SUB-015-B` map roles to permissions; `SUB-015-C` error shape.
- **TASK-016 — Wire auth guard into protected routes** (`Backend`, 1.25 h, risk High)
  - **Outcome:** Public GETs stay open; hold, booking, checkout, ticket, history, and staff routes are protected.
  - **Done when:** Anonymous protected requests return `401` and wrong-role requests return `403`.

---

## EPIC-03 — Railway Catalogue Management

### US-07 — Manage stations and routes

- **Parent epic:** EPIC-03
- **Story:** As an Admin, I want to create stations and ordered routes, so that trains can reference valid journeys.
- **Related use cases:** UC-19
- **Acceptance criteria:** AC-UC-19-01–05
- **Priority:** P0
- **Dependencies:** US-06
- **Estimate:** 4.75 h total — 3.00 h build / 1.75 h verification
- **Technical risk:** Medium — route ordering affects search.
- **Can start independently:** Admin form can use fixtures before APIs are ready.

**Tasks**

- **TASK-017 — Implement station API** (`Backend`, 1.50 h, risk Low)
  - **Outcome:** Admin can create/edit stations; duplicate codes are rejected.
  - **Done when:** Public list endpoint returns stations for search dropdowns.
- **TASK-018 — Implement route API** (`Backend`, 1.50 h, risk Medium)
  - **Outcome:** Admin can create/edit routes with at least two distinct ordered stops.
  - **Done when:** Repeated stops and fewer than two stops are rejected.
- **TASK-019 — Build Admin catalogue UI** (`Frontend`, 1.75 h, risk Low)
  - **Outcome:** Station and route forms/tables are visible only to Admin.
  - **Done when:** Duplicate and ordering errors are displayed clearly.
  - **Subtasks:** `SUB-019-A` station form; `SUB-019-B` ordered-stop editor; `SUB-019-C` error states.

### US-08 — Create train with fixed fare

- **Parent epic:** EPIC-03
- **Story:** As an Operator or Admin, I want to create a train with a route and fixed BDT fare, so that generated trips have a stable price.
- **Related use cases:** UC-16
- **Acceptance criteria:** AC-UC-16-01–05
- **Priority:** P0
- **Dependencies:** US-07
- **Estimate:** 3.00 h total — 2.00 h build / 1.00 h verification
- **Technical risk:** Low
- **Can start independently:** Train form can be stubbed with seeded routes.

**Tasks**

- **TASK-020 — Implement train and fare API** (`Backend`, 1.50 h, risk Low)
  - **Outcome:** Train number/name, route, and positive integer `fareBdt` are validated and stored.
  - **Done when:** Duplicate numbers and invalid fares are rejected; no capacity field exists.
- **TASK-021 — Build train management UI** (`Frontend`, 1.50 h, risk Low)
  - **Outcome:** Operator/Admin can create and edit trains.
  - **Done when:** Passenger and Operator see the correct navigation boundaries (Operator yes, Passenger no).

### US-09 — Manage schedules and generate trips

- **Parent epic:** EPIC-03
- **Story:** As an Operator or Admin, I want to create schedules and generate dated trips, so that passengers can search real journey dates.
- **Related use cases:** UC-17
- **Acceptance criteria:** AC-UC-17-01–06
- **Priority:** P0
- **Dependencies:** US-07, US-08
- **Estimate:** 6.25 h total — 4.25 h build / 2.00 h verification
- **Technical risk:** Medium — fare snapshot and 100-seat generation must be exact.
- **Can start independently:** Schedule form can be built with mock date output.

**Tasks**

- **TASK-022 — Implement schedule API** (`Backend`, 1.50 h, risk Low)
  - **Outcome:** Weekday rules, departure/arrival times, and next-day offset are stored in BD time.
  - **Done when:** Invalid weekday values are rejected.
- **TASK-023 — Implement trip generation API** (`Backend`, 1.75 h, risk Medium)
  - **Outcome:** Trips are generated only for dates matching weekday rules.
  - **Done when:** Invalid date ranges create no trips and fare is copied from the train.
  - **Subtasks:** `SUB-023-A` date/weekday filter; `SUB-023-B` fare snapshot; `SUB-023-C` idempotency check.
- **TASK-024 — Implement 100-seat creation** (`Backend/Database`, 1.50 h, risk Medium)
  - **Outcome:** Each generated trip has seats 1–100 with `available` status.
  - **Done when:** Duplicate seat insert fails and seat count is exactly 100.
- **TASK-025 — Build schedule and trip UI** (`Frontend`, 1.50 h, risk Low)
  - **Outcome:** Staff can create schedules and request trip generation.
  - **Done when:** Generated trip count and seat count are visible for confirmation.

---

## EPIC-04 — Train Search and Availability

### US-10 — Search scheduled trains

- **Parent epic:** EPIC-04
- **Story:** As a Guest, I want to search by origin, destination, and date, so that I can find trips without creating an account.
- **Related use cases:** UC-03
- **Acceptance criteria:** AC-UC-03-01–06
- **Priority:** P0
- **Dependencies:** US-07, US-09
- **Estimate:** 3.25 h total — 2.00 h build / 1.25 h verification
- **Technical risk:** Medium — route order and timezone must be correct.
- **Can start independently:** Search form can use fixture results before API exists.

**Tasks**

- **TASK-026 — Implement search API** (`Backend`, 1.75 h, risk Medium)
  - **Outcome:** Search validates origin/destination/date and returns only trips where origin precedes destination on the route.
  - **Done when:** Same-station, unknown-station, invalid-date, and empty-result cases behave as specified.
  - **Subtasks:** `SUB-026-A` validation; `SUB-026-B` route-order filter; `SUB-026-C` remaining-seat count.
- **TASK-027 — Build search UI** (`Frontend`, 1.50 h, risk Low)
  - **Outcome:** Public result cards show train, times, fare, and remaining seats.
  - **Done when:** Times are labelled in Bangladesh timezone and fares show BDT.

### US-11 — View seat availability

- **Parent epic:** EPIC-04
- **Story:** As a Guest, I want to see the 100 seats for one trip, so that I can decide whether to log in and book.
- **Related use cases:** UC-04
- **Acceptance criteria:** AC-UC-04-01–05
- **Priority:** P0
- **Dependencies:** US-09, US-10
- **Estimate:** 2.75 h total — 1.75 h build / 1.00 h verification
- **Technical risk:** Medium — lazy expiry must run before counts.
- **Can start independently:** Public grid can use fixture seat data before API exists.

**Tasks**

- **TASK-028 — Implement seat availability API** (`Backend`, 1.25 h, risk Medium)
  - **Outcome:** Returns exactly 100 seats with `available`, `held`, or `booked` state.
  - **Done when:** Expired holds are cleaned before the count is returned; trip isolation is verified.
- **TASK-029 — Build public seat grid** (`Frontend`, 1.50 h, risk Low)
  - **Outcome:** 10×10 grid shows seat number and state by text and colour; Guest selection is disabled.
  - **Done when:** Mobile width has no horizontal scroll and legend matches API states.

---

## EPIC-05 — Seat Selection and Reservation

### US-12 — Select seats

- **Parent epic:** EPIC-05
- **Story:** As a Passenger, I want to select one or more available numbered seats, so that I can choose where I sit.
- **Related use cases:** UC-05
- **Acceptance criteria:** AC-UC-05-01–05
- **Priority:** P0
- **Dependencies:** US-11
- **Estimate:** 1.75 h total — 1.25 h build / 0.50 h verification
- **Technical risk:** Low
- **Can start independently:** Yes, using fixture seat states.

**Tasks**

- **TASK-030 — Build seat selection UI** (`Frontend`, 1.75 h, risk Low)
  - **Outcome:** Passenger can select/deselect only available seats and sees count plus total fare.
  - **Done when:** Held/booked seats cannot be selected and zero-seat submission is blocked.

### US-13 — Hold seats

- **Parent epic:** EPIC-05
- **Story:** As a Passenger, I want the backend to hold all my selected seats at once, so that nobody else can take them while I pay.
- **Related use cases:** UC-07
- **Acceptance criteria:** AC-UC-07-01–06
- **Priority:** P0
- **Dependencies:** US-04, US-11, US-12
- **Estimate:** 5.75 h total — 3.50 h build / 2.25 h verification
- **Technical risk:** High — concurrency and all-or-none rollback.
- **Can start independently:** Concurrency test plan can be written before implementation.

**Tasks**

- **TASK-031 — Implement atomic hold API** (`Backend/Database`, 3.25 h, risk High)
  - **Outcome:** All requested seats transition from `available` to `held` or none do.
  - **Done when:** Concurrent last-seat test produces exactly one winner and seat numbers are sorted.
  - **Subtasks:** `SUB-031-A` validate trip/seats/ownership; `SUB-031-B` conditional atomic update; `SUB-031-C` insert hold and expiry.
- **TASK-032 — Implement partial-hold rollback** (`Backend`, 1.75 h, risk High)
  - **Outcome:** A conflict releases any seats already held for that attempt.
  - **Done when:** Two-of-three-available test leaves zero held seats.
- **TASK-033 — Add hold expiry configuration** (`Backend`, 0.75 h, risk Low)
  - **Outcome:** `HOLD_MINUTES` defaults to 10 and expiry comes from server time.
  - **Done when:** Browser clock changes do not affect `expiresAt`.

### US-14 — Enter passenger details and create pending booking

- **Parent epic:** EPIC-05
- **Story:** As a Passenger, I want to enter one named passenger and create a pending booking, so that the ticket can name the actual traveller even if I am buying for someone else.
- **Related use cases:** UC-06, UC-07
- **Acceptance criteria:** AC-UC-06-01–04, AC-UC-07-04
- **Priority:** P0
- **Dependencies:** US-12, US-13
- **Estimate:** 3.75 h total — 2.25 h build / 1.50 h verification
- **Technical risk:** Medium
- **Can start independently:** Form can be built with mock booking response.

**Tasks**

- **TASK-034 — Build named passenger form** (`Frontend`, 1.75 h, risk Low)
  - **Outcome:** Exactly one required passenger name, contact email, phone, and optional ID last four digits are accepted.
  - **Done when:** No card field, full ID field, age, or gender field appears.
- **TASK-035 — Implement pending booking creation** (`Backend`, 2.00 h, risk Medium)
  - **Outcome:** Booking stores buyer `userId`, named passenger, seats, and fare snapshot with `pending_payment` status.
  - **Done when:** Buyer differs from passenger in a test and both values remain distinct.
  - **Subtasks:** `SUB-035-A` server-side fare snapshot; `SUB-035-B` ownership check; `SUB-035-C` pending status.

### US-15 — Lazy hold expiry

- **Parent epic:** EPIC-05
- **Story:** As the System, I want expired holds released on the next relevant request, so that abandoned checkouts do not block seats without a background worker.
- **Related use cases:** UC-04, UC-11
- **Acceptance criteria:** AC-UC-04-04, AC-UC-11-03, AC-UC-11-04, AC-UC-11-05
- **Priority:** P0
- **Dependencies:** US-13
- **Estimate:** 4.50 h total — 2.75 h build / 1.75 h verification
- **Technical risk:** High — stale cleanup must not steal newer holds.
- **Can start independently:** Expiry tests can be drafted before cleanup service exists.

**Tasks**

- **TASK-036 — Implement lazy cleanup service** (`Backend`, 2.75 h, risk High)
  - **Outcome:** Availability, hold, checkout, and IPN routes call `releaseExpiredHolds()`.
  - **Done when:** Seat release matches both `holdId` and `held` status; newer holds remain untouched.
  - **Subtasks:** `SUB-036-A` expired-hold query; `SUB-036-B` hold-ID-scoped release; `SUB-036-C` route wiring.
- **TASK-037 — Write lazy expiry tests** (`Testing`, 1.75 h, risk High)
  - **Outcome:** Expiry, stale cleanup, and no-refund messaging are covered.
  - **Done when:** `TC-UC-04`, `TC-UC-07`, and `TC-UC-11` cover the linked criteria.

---

## EPIC-06 — Booking Management

### US-16 — Initiate checkout

- **Parent epic:** EPIC-06
- **Story:** As a Passenger, I want to start SSLCommerz checkout from my pending booking, so that I can pay on a hosted sandbox page.
- **Related use cases:** UC-08
- **Acceptance criteria:** AC-UC-08-01–05
- **Priority:** P0
- **Dependencies:** US-13, US-14
- **Estimate:** 2.75 h total — 1.75 h build / 1.00 h verification
- **Technical risk:** High — amount must come from the booking snapshot.
- **Can start independently:** Checkout button/state UI can be stubbed.

**Tasks**

- **TASK-038 — Implement checkout session API** (`Backend/Integration`, 2.75 h, risk High)
  - **Outcome:** Backend verifies ownership and active hold, then requests a sandbox session with BDT amount and `tranId`.
  - **Done when:** `GatewayPageURL` is stored/returned; expired hold creates no session; no card data is collected.
  - **Subtasks:** `SUB-038-A` ownership/expiry check; `SUB-038-B` sandbox initiation request; `SUB-038-C` session-key storage.

### US-17 — Confirm booking and generate ticket reference

- **Parent epic:** EPIC-06
- **Story:** As the System, I want to confirm a booking only after validated payment success and an active hold, so that a ticket exists only when payment is trustworthy.
- **Related use cases:** UC-10, UC-12
- **Acceptance criteria:** AC-UC-10-06, AC-UC-12-01–03
- **Priority:** P0
- **Dependencies:** US-21
- **Estimate:** 4.25 h total — 2.75 h build / 1.50 h verification
- **Technical risk:** High — duplicate confirmation must be impossible.
- **Can start independently:** Reference generator can be written and tested alone.

**Tasks**

- **TASK-039 — Implement confirmation service** (`Backend`, 2.00 h, risk High)
  - **Outcome:** Validated payment + active hold marks seats `booked` and booking `confirmed`.
  - **Done when:** No confirmation occurs from return URL alone or from an expired hold.
- **TASK-040 — Implement booking reference generator** (`Backend`, 1.00 h, risk Medium)
  - **Outcome:** One unique uppercase reference is assigned on confirmation.
  - **Done when:** Duplicate generation is rejected and retried.
- **TASK-041 — Implement ticket data view** (`Backend/Frontend`, 1.25 h, risk Low)
  - **Outcome:** Backend exposes confirmed ticket data with all required fields.
  - **Done when:** Pending/failed bookings expose no ticket.

### US-18 — Handle payment failure, cancel, and expiry

- **Parent epic:** EPIC-06
- **Story:** As the System, I want failed, cancelled, and expired outcomes to release seats without issuing a ticket, so that inventory is not wasted.
- **Related use cases:** UC-11
- **Acceptance criteria:** AC-UC-11-01, AC-UC-11-02, AC-UC-11-04, AC-UC-11-05
- **Priority:** P0
- **Dependencies:** US-21
- **Estimate:** 1.75 h total — 1.00 h build / 0.75 h verification
- **Technical risk:** High
- **Can start independently:** Outcome-to-status mapping can be documented before wiring IPN.

**Tasks**

- **TASK-042 — Implement failure and cancel handling** (`Backend`, 1.75 h, risk High)
  - **Outcome:** Validated failure/cancel updates booking and payment statuses and releases seats.
  - **Done when:** No ticket or refund notice is produced for any failure outcome.

### US-19 — View exceptions

- **Parent epic:** EPIC-06
- **Story:** As an Admin, I want to see validated payments that could not be fulfilled, so that I can investigate without a refund or edit action.
- **Related use cases:** UC-21
- **Acceptance criteria:** AC-UC-21-01–04
- **Priority:** P0
- **Dependencies:** US-21
- **Estimate:** 1.50 h total — 0.75 h build / 0.75 h verification
- **Technical risk:** Low
- **Can start independently:** Empty-state UI can be stubbed.

**Tasks**

- **TASK-043 — Implement exceptions API and UI** (`Backend/Frontend`, 1.50 h, risk Low)
  - **Outcome:** Admin sees flagged bookings with reason, status, and timestamp.
  - **Done when:** No refund, edit, or ticket-issue control exists; non-Admin access is denied.

### US-21 — Validate IPN and deduplicate notifications

- **Parent epic:** EPIC-07 (also traced to EPIC-06)
- **Story:** As the System, I want to validate every payment notification with SSLCommerz and deduplicate validation IDs, so that only real, matching payments confirm bookings once.
- **Related use cases:** UC-10, UC-22
- **Acceptance criteria:** AC-UC-10-01–07, AC-UC-22-01–04
- **Priority:** P0
- **Dependencies:** US-16, US-20
- **Estimate:** 7.50 h total — 4.75 h build / 2.75 h verification
- **Technical risk:** Very high — this is the payment trust boundary.
- **Can start independently:** Validation-client unit tests and dedupe schema can be prepared before IPN route is live.

**Tasks**

- **TASK-045 — Implement IPN route** (`Backend/Integration`, 2.00 h, risk High)
  - **Outcome:** `/api/payments/ipn` accepts form-encoded POST and requires `tran_id` and `val_id`.
  - **Done when:** Missing fields return validation error and change no state.
- **TASK-046 — Implement Order Validation API client** (`Backend/Integration`, 2.25 h, risk Very High)
  - **Outcome:** Backend calls the sandbox validation endpoint with validation ID and store credentials.
  - **Done when:** Only `VALID`/`VALIDATED` with matching transaction is accepted.
  - **Subtasks:** `SUB-046-A` request/response mapping; `SUB-046-B` provider-error handling; `SUB-046-C` status mapping.
- **TASK-047 — Implement validation-id deduplication** (`Backend/Database`, 1.50 h, risk High)
  - **Outcome:** Repeated `val_id` returns success without repeating confirmation or email.
  - **Done when:** Replay test produces one reference, one ticket, and one email attempt.
- **TASK-048 — Implement amount, transaction, and currency checks** (`Backend`, 1.75 h, risk Very High)
  - **Outcome:** Validated amount equals booking fare snapshot, currency is BDT, and transaction ID matches.
  - **Done when:** Amount/currency/transaction mismatch rejects confirmation and logs the reason.

---

## EPIC-07 — SSLCommerz Payment Integration

### US-20 — Hosted checkout redirect

- **Parent epic:** EPIC-07
- **Story:** As a Passenger, I want to be redirected to the SSLCommerz-hosted page, so that card details are entered only on the payment provider's site.
- **Related use cases:** UC-09
- **Acceptance criteria:** AC-UC-09-01–04
- **Priority:** P0
- **Dependencies:** US-16
- **Estimate:** 1.50 h total — 1.00 h build / 0.50 h verification
- **Technical risk:** Medium
- **Can start independently:** Redirect/loading/error UI can be stubbed.

**Tasks**

- **TASK-044 — Implement gateway redirect UI** (`Frontend`, 1.50 h, risk Medium)
  - **Outcome:** Passenger is sent to `GatewayPageURL`; success/fail/cancel pages fetch backend status.
  - **Done when:** Manually opened success URL shows “payment not validated” and no card fields exist.

---

## EPIC-08 — Digital Tickets and Booking History

### US-22 — Digital ticket

- **Parent epic:** EPIC-08
- **Story:** As a Passenger, I want to open a confirmed digital ticket, so that I have a clear record of the journey.
- **Related use cases:** UC-12, UC-14
- **Acceptance criteria:** AC-UC-12-02, AC-UC-14-01–04
- **Priority:** P0
- **Dependencies:** US-17
- **Estimate:** 1.50 h total — 1.00 h build / 0.50 h verification
- **Technical risk:** Low
- **Can start independently:** Ticket layout can use fixture data.

**Tasks**

- **TASK-049 — Implement ticket page** (`Frontend`, 1.50 h, risk Low)
  - **Outcome:** Reference, train, journey date/times, named passenger, seats, total paid, and statuses are shown.
  - **Done when:** Another Passenger's reference is denied; staff view is read-only.

### US-23 — Booking history

- **Parent epic:** EPIC-08
- **Story:** As a Passenger, I want to see only my own bookings, so that I can review past confirmed trips.
- **Related use cases:** UC-15
- **Acceptance criteria:** AC-UC-15-01–04
- **Priority:** P0
- **Dependencies:** US-17
- **Estimate:** 1.75 h total — 1.00 h build / 0.75 h verification
- **Technical risk:** Medium — ownership filter must be server-side.
- **Can start independently:** History list can use fixture data.

**Tasks**

- **TASK-050 — Implement history API and UI** (`Backend/Frontend`, 1.75 h, risk Medium)
  - **Outcome:** Bookings are filtered by logged-in buyer `userId` and sorted newest first.
  - **Done when:** Empty state and unauthenticated denial work; required fields are shown.

### US-24 — Staff booking visibility

- **Parent epic:** EPIC-08
- **Story:** As an Operator or Admin, I want to view all bookings read-only, so that I can support the demo without changing records.
- **Related use cases:** UC-18
- **Acceptance criteria:** AC-UC-18-01–04
- **Priority:** P0
- **Dependencies:** US-17
- **Estimate:** 1.75 h total — 1.00 h build / 0.75 h verification
- **Technical risk:** Medium — no write controls may exist.
- **Can start independently:** Read-only table can use fixture data.

**Tasks**

- **TASK-051 — Implement staff bookings API and UI** (`Backend/Frontend`, 1.75 h, risk Medium)
  - **Outcome:** Staff list all bookings with optional trip filter.
  - **Done when:** No create, edit, cancel, or refund control exists and Passenger access is denied.

---

## EPIC-09 — Email Notifications

### US-25 — Confirmation email

- **Parent epic:** EPIC-09
- **Story:** As a Passenger, I want one confirmation email after payment, so that I have proof of booking.
- **Related use cases:** UC-13
- **Acceptance criteria:** AC-UC-13-01, AC-UC-13-02, AC-UC-13-05
- **Priority:** P0
- **Dependencies:** US-17
- **Estimate:** 2.75 h total — 1.75 h build / 1.00 h verification
- **Technical risk:** Medium — external SMTP dependency.
- **Can start independently:** HTML/text template can be written before SMTP client exists.

**Tasks**

- **TASK-052 — Implement SMTP client** (`Backend/Integration`, 1.50 h, risk Medium)
  - **Outcome:** Confirmation is sent to the registered email address using environment variables.
  - **Done when:** No credential is hard-coded and send result is returned to the caller.
  - **Subtasks:** `SUB-052-A` transport config; `SUB-052-B` send function; `SUB-052-C` timeout handling.
- **TASK-053 — Add email template** (`Backend`, 1.25 h, risk Low)
  - **Outcome:** Email contains reference, train details, named passenger, seats, and total paid.
  - **Done when:** Content matches confirmed booking fields exactly in a test.

### US-26 — Email failure handling

- **Parent epic:** EPIC-09
- **Story:** As a system owner, I want email failures recorded without un-confirming a booking, so that proof of payment remains stable.
- **Related use cases:** UC-13
- **Acceptance criteria:** AC-UC-13-03, AC-UC-13-04
- **Priority:** P0
- **Dependencies:** US-25
- **Estimate:** 1.00 h total — 0.50 h build / 0.50 h verification
- **Technical risk:** Low
- **Can start independently:** Status mapping can be defined before SMTP test.

**Tasks**

- **TASK-054 — Implement email status logging** (`Backend`, 1.00 h, risk Low)
  - **Outcome:** `emailStatus` becomes `sent` or `failed`; failure is logged.
  - **Done when:** Failed SMTP does not change `confirmed` booking status.

---

## EPIC-10 — Testing and Deployment

### US-27 — Automated and manual tests

- **Parent epic:** EPIC-10
- **Story:** As a developer, I want the full test suite and manual checklists completed, so that MVP exit criteria are proven before deployment.
- **Related use cases:** All (`UC-01`–`UC-22`)
- **Acceptance criteria:** All `AC-UC-##-##` items via `TC-UC-01`–`TC-UC-22`
- **Priority:** P0
- **Dependencies:** US-01–US-26
- **Estimate:** 4.00 h total — 0.50 h build / 3.50 h verification
- **Technical risk:** Medium — finding defects late is likely.
- **Can start independently:** Test cases can be drafted throughout earlier sprints; final execution waits for features.

**Tasks**

- **TASK-055 — Complete full automated test suite** (`Testing`, 4.00 h, risk Medium)
  - **Outcome:** Every `TC-UC-01`–`TC-UC-22` has been executed with evidence.
  - **Done when:** Role, concurrency, expiry, IPN validation, dedupe, email-failure, and no-refund checks pass.
  - **Subtasks:** `SUB-055-A` domain/integration tests; `SUB-055-B` manual browser checklist; `SUB-055-C` SSLCommerz sandbox checklist.

### US-28 — Deployment and smoke test

- **Parent epic:** EPIC-10
- **Story:** As a developer, I want the app deployed on Vercel with Atlas, SSLCommerz sandbox, and SMTP configured, so that the approved MVP can be demonstrated online.
- **Related use cases:** All (`UC-01`–`UC-22`)
- **Acceptance criteria:** Deployment and smoke checks from `docs/08-development-timeline.md`; linked `TC-UC-01`–`TC-UC-22` smoke subset
- **Priority:** P0
- **Dependencies:** US-27
- **Estimate:** 6.00 h total — 3.50 h build/config / 2.50 h verification
- **Technical risk:** High — Vercel function, IPN URL, CORS, and SMTP can each fail independently.
- **Can start independently:** `vercel.json` and env template can be prepared before final tests pass.

**Tasks**

- **TASK-056 — Add Vercel function configuration** (`Backend/Deployment`, 2.00 h, risk High)
  - **Outcome:** Express app is exported as a Vercel-compatible handler and `/api/(.*)` rewrites correctly.
  - **Done when:** Health and Better Auth endpoints respond after deployment.
- **TASK-057 — Configure environment variables** (`Deployment`, 1.50 h, risk High)
  - **Outcome:** Backend-only secrets and frontend-only public URLs are set correctly.
  - **Done when:** No secret appears in the client bundle or repository.
- **TASK-058 — Complete deployed smoke test** (`Testing/Deployment`, 2.50 h, risk High)
  - **Outcome:** Public search → hold → sandbox payment → ticket → email works on deployed URLs.
  - **Done when:** CORS, IPN visibility, duplicate `val_id`, failure/cancel, and sandbox-only checks pass.
  - **Subtasks:** `SUB-058-A` happy path; `SUB-058-B` failure/cancel path; `SUB-058-C` secret/config audit.

### US-29 — GitHub project board and governance

- **Parent epic:** EPIC-10
- **Story:** As a developer, I want a documented GitHub Projects structure and readiness/done rules, so that implementation can be tracked consistently after approval.
- **Related use cases:** N/A (governance)
- **Acceptance criteria:** N/A; verified by review of `06-definition-of-ready-done.md`.
- **Priority:** P1
- **Dependencies:** None
- **Estimate:** 2.00 h total — 1.00 h build / 1.00 h verification
- **Technical risk:** Low
- **Can start independently:** Yes. No issues or board changes may be created before explicit approval.

**Tasks**

- **TASK-059 — Document GitHub project board structure** (`Planning`, 1.00 h, risk Low)
  - **Outcome:** Fields, statuses, labels, milestones, views, and templates are specified.
  - **Done when:** Instructions can be followed without creating anything during Stage 03.
- **TASK-060 — Document DoR and DoD** (`Planning`, 1.00 h, risk Low)
  - **Outcome:** Ready and Done checklists are explicit and usable for every issue.
  - **Done when:** Reviewer confirms each checklist item is observable.

---

## 5. Prioritization and dependency notes

### 5.1 Critical dependency chain

```text
US-01 → US-02
     → US-03 → US-04 → US-06
                    → US-05
US-06 → US-07 → US-08 → US-09 → US-10 → US-11
US-11 → US-12 → US-13 → US-14 → US-16 → US-20 → US-21
US-21 → US-17 → US-22 / US-23 / US-24 / US-25 → US-26
US-15 → US-18 / US-21
US-27 → US-28
US-29 is independent of product code.
```

### 5.2 High-risk tasks

| Task | Risk | Reason | Mitigation |
| --- | --- | --- | --- |
| TASK-015 | High | Role escalation is a release blocker. | Server-side middleware plus role tests in S1. |
| TASK-031 | High | Atomic all-or-none hold under concurrency. | Conditional updates, sorted seats, concurrent test in S3. |
| TASK-032 | High | Partial hold could leak inventory. | Explicit rollback and two-of-three test. |
| TASK-036 | High | Stale cleanup could release a newer hold. | Release only where `holdId` matches. |
| TASK-038 | High | Client-supplied amount must never be trusted. | Amount read from booking snapshot only. |
| TASK-045 | High | IPN is an external trust boundary. | Require `tran_id` and `val_id`; no state change on invalid input. |
| TASK-046 | Very high | Fraudulent or forged success must not confirm. | Official Order Validation API only. |
| TASK-047 | High | Replayed IPN could duplicate ticket/email. | Unique `val_id` log and replay test. |
| TASK-048 | Very high | Mismatched amount/currency must not confirm. | Compare validated BDT amount and transaction ID. |
| TASK-056 | High | Vercel function wrapping can break all APIs. | Deploy early preview and check health endpoints. |
| TASK-058 | High | Deployed payment/email config differs from local. | Full deployed smoke test and secret audit. |

### 5.3 Independent work opportunities

| Work | Can be prepared before dependency is complete |
| --- | --- |
| TASK-002, TASK-003 | Immediately, with placeholder values. |
| TASK-007, TASK-009, TASK-012 | UI forms/tables with fixtures before auth wiring. |
| TASK-014, TASK-037 | Test cases and Given-When-Then steps before implementation. |
| TASK-019, TASK-021, TASK-025 | Admin/staff screens with mock data before APIs are final. |
| TASK-027, TASK-029, TASK-030, TASK-034, TASK-049, TASK-050, TASK-051 | Frontend layouts with fixture data. |
| TASK-040, TASK-053 | Reference generator and email template in isolation. |
| TASK-046, TASK-047 | Validation client and dedupe schema before IPN route goes live. |
| TASK-056, TASK-059, TASK-060 | Config/governance drafts before final tests. |

### 5.4 Scope guardrails

- No Stripe task exists. Any Stripe reference in a legacy brief is stale.
- No cancellation, refund, waitlist, RAC, quota, seat class, capacity edit, staff booking write, real-time tracking, mobile app, advanced analytics, external railway integration, card field, live credential, or real-money task exists.
- If any such idea appears during implementation, record it as Version 2/Future in `docs/03-mvp-scope.md` and do not add it silently.

---

## 6. Backlog handoff rule

This backlog is **proposed**, not approved for implementation. Implementation starts only after the user approves the Stage 03 planning documents. On approval:

1. Create the GitHub project structure described in `06-definition-of-ready-done.md`.
2. Create Epic and User Story issues first, then attach tasks as checklists or linked issues.
3. Apply DoR before moving any story to `Ready`.
4. Apply DoD before moving any story to `Done`.
5. Do not mark `US-29` complete until the board/templates are actually created; Stage 03 only documents them.
