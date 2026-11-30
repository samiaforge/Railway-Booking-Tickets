# Stage 03 — Sprint and Milestone Plan

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Proposed for approval |
| Source | `docs/project-planning/04-product-backlog.md`; `docs/03-mvp-scope.md`; `docs/08-development-timeline.md` |
| Scope | Approved MVP only. No application implementation is included in this stage. |
| Duration | 10 weeks, 5 two-week sprints |
| Payment note | All payment work is **SSLCommerz sandbox hosted checkout + backend IPN validation**. Stripe is removed. |

---

## 1. Execution approach

Two-week sprints are chosen because one beginner developer working 10–12 h/week needs enough time to finish a vertical slice, test it, and recover from debugging without weekly planning overhead.

The sprints follow one dependency chain:

```text
Foundation → Auth/Roles → Catalogue → Public Search/Availability
→ Seat Selection/Hold/Checkout → SSLCommerz Validation/Confirmation
→ Ticket/History/Email → Staff Views/Testing/Deployment
```

### 1.1 Capacity model

| Basis | Hours/week | Per 2-week sprint | 10-week total |
| --- | ---: | ---: | ---: |
| Minimum availability | 10 | 20 | 100 |
| Planning baseline | 11 | 22 | 110 |
| Stretch availability | 12 | 24 | 120 |

The backlog contains **95.75 h of planned task work**.

| Sprint | Weeks | Baseline capacity | Planned work | Baseline buffer | Stretch capacity | Stretch buffer |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| S1 | 1–2 | 22.00 | 20.00 | 2.00 | 24.00 | 4.00 |
| S2 | 3–4 | 22.00 | 20.00 | 2.00 | 24.00 | 4.00 |
| S3 | 5–6 | 22.00 | 20.00 | 2.00 | 24.00 | 4.00 |
| S4 | 7–8 | 22.00 | 18.25 | 3.75 | 24.00 | 5.75 |
| S5 | 9–10 | 22.00 | 17.50 | 4.50 | 24.00 | 6.50 |
| **Total** | **1–10** | **110.00** | **95.75** | **14.25** | **120.00** | **24.25** |

**Capacity verdict:** The plan fits 10 weeks at the 11 h/week baseline and still fits the 10 h/week minimum, but the minimum leaves only 4.25 h total buffer. If only 10 h/week is available, protect role, concurrency, expiry, IPN, and deployment checks first; defer UI polish within S5 rather than cutting safety tests.

### 1.2 Work hour legend

Planned hours include implementation plus each task's local verification, as defined in `04-product-backlog.md`. They do not include waiting for an external provider or mentor review.

---

## 2. Sprint 1 — Foundation, authentication, and role safety

| Field | Value |
| --- | --- |
| Sprint ID | S1 |
| Duration | Weeks 1–2 |
| Sprint goal | Create a repeatable local project with seed data, Better Auth login, and server-enforced roles. |
| Included epics | EPIC-01, EPIC-02 |
| Included stories | US-01, US-02, US-03, US-04, US-05, US-06 |
| Planned tasks | TASK-001–TASK-016 |
| Planned workload | 20.00 h |
| Buffer | 2.00 h at baseline; 4.00 h at stretch |
| Dependencies | Atlas M0 access and local Node/React setup available in Week 1. |
| Expected deliverables | Repo structure, `.env.example`, fictional-data banner, Atlas connection, seed data, indexes, registration/login, JWT retrieval, Admin role UI, role middleware, auth/role tests. |

### 2.1 Task allocation

| Story | Tasks | Hours |
| --- | --- | ---: |
| US-01 | TASK-001, TASK-002, TASK-003 | 2.25 |
| US-02 | TASK-004, TASK-005, TASK-006 | 4.50 |
| US-03 | TASK-007, TASK-008 | 3.00 |
| US-04 | TASK-009, TASK-010 | 2.25 |
| US-05 | TASK-012, TASK-013 | 2.75 |
| US-06 | TASK-011, TASK-014, TASK-015, TASK-016 | 5.25 |
| **Total** |  | **20.00** |

### 2.2 Sprint acceptance criteria

- AC-UC-01-01–04 pass: public signup creates `passenger` only.
- AC-UC-02-01–05 pass: login works; missing, wrong-role, expired, or altered tokens are denied.
- AC-UC-20-01–05 pass: only Admin can list users and change roles.
- Seed counts and unique indexes are verified.
- Fictional-data banner is visible on public and logged-in pages.

### 2.3 Sprint exit criteria

- All S1 tasks satisfy their backlog “done when” conditions.
- `TC-UC-01`, `TC-UC-02`, and `TC-UC-20` pass with evidence.
- Three demo roles can log in and see role-appropriate navigation.
- No real secret is committed.
- Any overrun is absorbed by the stated buffer, not by moving safety tests out.

---

## 3. Sprint 2 — Catalogue, search, and public availability

| Field | Value |
| --- | --- |
| Sprint ID | S2 |
| Duration | Weeks 3–4 |
| Sprint goal | Let staff create the railway catalogue and let anyone search trips and view trip-specific seats. |
| Included epics | EPIC-03, EPIC-04 |
| Included stories | US-07, US-08, US-09, US-10, US-11 |
| Planned tasks | TASK-017–TASK-029 |
| Planned workload | 20.00 h |
| Buffer | 2.00 h at baseline; 4.00 h at stretch |
| Dependencies | S1 role guards and seeded Admin/Operator accounts. |
| Expected deliverables | Station/route APIs and UI, train/fare APIs and UI, schedule/trip generation, 100 seats per trip, public search, public seat grid. |

### 3.1 Task allocation

| Story | Tasks | Hours |
| --- | --- | ---: |
| US-07 | TASK-017, TASK-018, TASK-019 | 4.75 |
| US-08 | TASK-020, TASK-021 | 3.00 |
| US-09 | TASK-022, TASK-023, TASK-024, TASK-025 | 6.25 |
| US-10 | TASK-026, TASK-027 | 3.25 |
| US-11 | TASK-028, TASK-029 | 2.75 |
| **Total** |  | **20.00** |

### 3.2 Sprint acceptance criteria

- AC-UC-19-01–05 pass: Admin manages valid stations/routes; others cannot.
- AC-UC-16-01–05 pass: trains have fixed integer BDT fare and no capacity field.
- AC-UC-17-01–06 pass: weekday generation, fare snapshot, and exactly 100 seats.
- AC-UC-03-01–06 pass: public search works and rejects invalid criteria.
- AC-UC-04-01–05 pass: public seat grid shows exactly 100 seats by trip, read-only for Guests.

### 3.3 Sprint exit criteria

- All S2 tasks satisfy their backlog “done when” conditions.
- `TC-UC-16`, `TC-UC-17`, `TC-UC-19`, `TC-UC-03`, and `TC-UC-04` pass.
- Two trips of the same train on different dates have independent availability.
- Fare edits affect only newer trips.
- Times display in Bangladesh timezone and money in BDT.

---

## 4. Sprint 3 — Seat selection, hold, lazy expiry, checkout initiation

| Field | Value |
| --- | --- |
| Sprint ID | S3 |
| Duration | Weeks 5–6 |
| Sprint goal | Turn public availability into a safe Passenger booking flow that is ready for payment. |
| Included epics | EPIC-05, EPIC-06, EPIC-07 |
| Included stories | US-12, US-13, US-14, US-15, US-16, US-20 |
| Planned tasks | TASK-030–TASK-038, TASK-044 |
| Planned workload | 20.00 h |
| Buffer | 2.00 h at baseline; 4.00 h at stretch |
| Dependencies | S2 seat API and search results; S1 JWT/ownership checks. |
| Expected deliverables | Seat selection UI, named passenger form, pending booking, atomic hold, partial rollback, lazy cleanup, checkout session API, gateway redirect UI. |

### 4.1 Task allocation

| Story | Tasks | Hours |
| --- | --- | ---: |
| US-12 | TASK-030 | 1.75 |
| US-13 | TASK-031, TASK-032, TASK-033 | 5.75 |
| US-14 | TASK-034, TASK-035 | 3.75 |
| US-15 | TASK-036, TASK-037 | 4.50 |
| US-16 | TASK-038 | 2.75 |
| US-20 | TASK-044 | 1.50 |
| **Total** |  | **20.00** |

### 4.2 Sprint acceptance criteria

- AC-UC-05-01–05 pass: only available seats can be selected; total fare matches fixed trip fare.
- AC-UC-06-01–04 pass: exactly one named passenger; buyer may differ; no card/full-ID fields.
- AC-UC-07-01–06 pass: all-or-none hold, 10-minute server expiry, anonymous hold denied.
- AC-UC-04-04 and AC-UC-11-03–05 pass: expired seats are released lazily with no refund message.
- AC-UC-08-01–05 and AC-UC-09-03–04 pass: backend creates sandbox session; return UI does not confirm; no card fields.

### 4.3 Sprint exit criteria

- All S3 tasks satisfy their backlog “done when” conditions.
- `TC-UC-05`, `TC-UC-06`, `TC-UC-07`, `TC-UC-08`, and the expiry parts of `TC-UC-04`/`TC-UC-11` pass.
- Concurrent last-seat test produces exactly one winner.
- Two-of-three-available conflict leaves zero held seats.
- Browser clock change does not extend hold expiry.
- Stale cleanup cannot release a newer hold.

---

## 5. Sprint 4 — SSLCommerz validation, confirmation, ticket, history, exceptions

| Field | Value |
| --- | --- |
| Sprint ID | S4 |
| Duration | Weeks 7–8 |
| Sprint goal | Make payment truth backend-authoritative and issue tickets only after validated success. |
| Included epics | EPIC-06, EPIC-07, EPIC-08 |
| Included stories | US-21, US-17, US-18, US-19, US-22, US-23 |
| Planned tasks | TASK-039–TASK-043, TASK-045–TASK-050 |
| Planned workload | 18.25 h |
| Buffer | 3.75 h at baseline; 5.75 h at stretch |
| Dependencies | S3 checkout session and active holds; SSLCommerz sandbox credentials, IPN URL, and return URLs available in preview or sandbox tooling. |
| Expected deliverables | IPN route, Order Validation API client, deduplication, amount/transaction/currency checks, confirmation service, booking reference, ticket data/page, booking history, failure/cancel handling, Admin exceptions view. |

### 5.1 Task allocation

| Story | Tasks | Hours |
| --- | --- | ---: |
| US-21 | TASK-045, TASK-046, TASK-047, TASK-048 | 7.50 |
| US-17 | TASK-039, TASK-040, TASK-041 | 4.25 |
| US-18 | TASK-042 | 1.75 |
| US-19 | TASK-043 | 1.50 |
| US-22 | TASK-049 | 1.50 |
| US-23 | TASK-050 | 1.75 |
| **Total** |  | **18.25** |

### 5.2 Sprint acceptance criteria

- AC-UC-10-01–07 pass: Order Validation API is called; only `VALID`/`VALIDATED` with matching transaction, BDT amount, and currency confirms.
- AC-UC-22-01–04 pass: replayed `val_id` causes no second confirmation or email.
- AC-UC-12-01–04 and AC-UC-14-01–04 pass: one unique reference and correct ticket fields.
- AC-UC-15-01–04 pass: Passenger sees only own confirmed bookings.
- AC-UC-11-01–02 and AC-UC-21-01–04 pass: failure/cancel releases seats; late success is flagged with no refund action.
- Manually opening a success URL never confirms payment.

### 5.3 Sprint exit criteria

- All S4 tasks satisfy their backlog “done when” conditions.
- `TC-UC-10`, `TC-UC-22`, `TC-UC-12`, `TC-UC-14`, `TC-UC-15`, `TC-UC-11`, and `TC-UC-21` pass.
- Sandbox success confirms; sandbox failure/cancel releases seats.
- Amount mismatch, currency mismatch, and forged status reject confirmation.
- No card detail is stored and no refund UI/API exists.
- Payment provider debugging uses the extra buffer; no safety test is skipped.

---

## 6. Sprint 5 — Staff views, email, hardening, deployment, governance

| Field | Value |
| --- | --- |
| Sprint ID | S5 |
| Duration | Weeks 9–10 |
| Sprint goal | Finish staff visibility and email, prove all tests, deploy the MVP, and prepare governance artifacts. |
| Included epics | EPIC-08, EPIC-09, EPIC-10 |
| Included stories | US-24, US-25, US-26, US-27, US-28, US-29 |
| Planned tasks | TASK-051–TASK-060 |
| Planned workload | 17.50 h |
| Buffer | 4.50 h at baseline; 6.50 h at stretch |
| Dependencies | S4 confirmed booking; SMTP provider; Vercel projects; **explicit user approval before creating GitHub issues/board**. |
| Expected deliverables | Read-only staff bookings view, confirmation email with status logging, full test evidence, Vercel deployment, deployed smoke test, GitHub board structure/templates documented and created after approval, README/demo script. |

### 6.1 Task allocation

| Story | Tasks | Hours |
| --- | --- | ---: |
| US-24 | TASK-051 | 1.75 |
| US-25 | TASK-052, TASK-053 | 2.75 |
| US-26 | TASK-054 | 1.00 |
| US-27 | TASK-055 | 4.00 |
| US-28 | TASK-056, TASK-057, TASK-058 | 6.00 |
| US-29 | TASK-059, TASK-060 | 2.00 |
| **Total** |  | **17.50** |

### 6.2 Sprint acceptance criteria

- AC-UC-18-01–04 pass: staff bookings are read-only; no booking writes exist.
- AC-UC-13-01–05 pass: one email attempt to the registered address with matching fields; failure is logged without un-confirming.
- Every `TC-UC-01`–`TC-UC-22` has pass/fail evidence.
- Deployed health, auth, public search, sandbox payment, ticket, history, and email checks pass.
- GitHub board, labels, milestones, and templates follow `06-definition-of-ready-done.md` **only after approval**.

### 6.3 Sprint exit criteria

- All S5 tasks satisfy their backlog “done when” conditions.
- Milestone M6 completion criteria are met.
- No P0 defect remains open.
- No secret, live credential, card field, cancellation, refund, staff booking write, or out-of-scope feature exists.
- README lets another developer reproduce setup and the demo.
- Final go/no-go checklist from `docs/08-development-timeline.md` is complete.

---

## 7. Milestones

| Milestone | Name | Target week | Related epics | Expected deliverables | Completion criteria |
| --- | --- | --- | --- | --- | --- |
| M1 | Project Foundation Ready | Week 1 | EPIC-01 | Repo structure, `.env.example`, banner, Atlas connection, seed data, indexes | Local app starts; seed counts and unique indexes verified; no secrets committed. |
| M2 | Authentication and Role Management Complete | Week 2 | EPIC-02 | Registration, login, JWT retrieval, role middleware, user/role admin UI, auth tests | AC-UC-01/02/20 pass; public signup cannot create staff; role tests pass. |
| M3 | Train Catalogue and Search Complete | Week 4 | EPIC-03, EPIC-04 | Stations/routes, trains/fares, schedules/trips, 100 seats, public search and seat grid | AC-UC-16/17/19/03/04 pass; fare snapshot and trip isolation verified. |
| M4 | Seat Selection and Booking Ready for Payment | Week 6 | EPIC-05, EPIC-06, EPIC-07 | Seat selection, named passenger, pending booking, atomic hold, lazy expiry, checkout initiation, redirect UI | AC-UC-05/06/07/08 pass; concurrency, rollback, and expiry tests pass. |
| M5 | SSLCommerz Test Mode and Email Integration Complete | Week 9 | EPIC-06, EPIC-07, EPIC-08, EPIC-09 | Validated IPN confirmation, dedupe, failure handling, ticket, history, exceptions, confirmation email | AC-UC-10/11/12/13/14/15/21/22 pass; replay produces no duplicate; email fields match booking. |
| M6 | Testing and Deployment Complete | Week 10 | EPIC-10 | Full test evidence, Vercel deployment, smoke test, governance artifacts, README | Deployed end-to-end flow passes; go/no-go checklist complete; no P0 defect or out-of-scope feature. |

> M5 replaces the stale “Stripe Test Mode” milestone name from the Stage 03 brief with the approved SSLCommerz sandbox scope. Email delivery is completed in Week 9, after payment confirmation is proven in Week 8.

---

## 8. Concise project execution roadmap

| Weeks | Focus | Stories | Milestone |
| --- | --- | --- | --- |
| 1 | Project foundation, seed, indexes | US-01, US-02 | M1 |
| 2 | Better Auth, roles, role safety | US-03–US-06 | M2 |
| 3–4 | Catalogue, schedules, trips, public search/seats | US-07–US-11 | M3 |
| 5–6 | Seat selection, named passenger, hold, expiry, checkout start | US-12–US-16, US-20 | M4 |
| 7–8 | IPN validation, confirmation, reference, ticket, history, exceptions | US-17–US-19, US-21–US-23 | Toward M5 |
| 9 | Staff views, email, full test execution | US-24–US-27 | M5 |
| 10 | Deployment, smoke test, governance handover | US-28, US-29 | M6 |

**Roadmap summary:** Foundation and role safety first; catalogue before search; search before seat inventory; inventory before holds; holds before checkout; checkout before validation; validation before ticket/email; all features before deployment. No implementation starts before approval.

---

## 9. Dependency validation

| Dependency | Where it is satisfied |
| --- | --- |
| Atlas connection and seed before auth data | S1: TASK-004/005/006 before TASK-008. |
| Admin role exists before catalogue writes | S1 completes M2 before S2 TASK-017–019. |
| Routes exist before trains | S2 TASK-017/018 before TASK-020. |
| Trains exist before schedules/trips | S2 TASK-020 before TASK-022/023/024. |
| Trips/seats exist before search and availability | S2 TASK-024 before TASK-026/028. |
| Availability before seat selection/hold | S2 TASK-028/029 before S3 TASK-030/031. |
| Auth/ownership before hold | S1 TASK-015/016 before S3 TASK-031. |
| Hold before named-passenger booking | S3 TASK-031 before TASK-035. |
| Hold and expiry before checkout | S3 TASK-031/036 before TASK-038. |
| Checkout before IPN validation | S3 TASK-038/044 before S4 TASK-045–048. |
| IPN validation before confirmation/reference | S4 TASK-045–048 before TASK-039/040. |
| Confirmation before ticket/history/email | S4 TASK-039 before TASK-041/049/050; S5 TASK-052/053. |
| Tests before deployment | S4 tests plus S5 TASK-055 before TASK-056–058. |
| GitHub board after explicit approval | TASK-059/060 documented now; creation only after user approval. |

### 9.1 Decision gates

| Gate | Decision needed before work starts | Status |
| --- | --- | --- |
| G0 | User approval of all six Stage 03 planning documents | **Pending — this is the current request.** |
| G1 | SSLCommerz sandbox credentials and URLs are available | Required before S4; sandbox only. |
| G2 | SMTP test provider/inbox is available | Required before S5 email verification. |
| G3 | Vercel projects and Atlas network access are available | Required before S5 deployment. |

No product behavior decision is blocking the plan. `AMB-010`, `AMB-011`, and `AMB-012` are deferred to a future version by the approved SRS; `AMB-013` is not applicable because no refund exists.

---

## 10. Buffer and overrun rules

1. Buffers are for debugging, not for adding scope.
2. S4 and S5 intentionally have larger buffers because payment provider and deployment failures are hardest to predict.
3. If S1–S3 overrun, reduce optional UI polish only; never remove role, concurrency, rollback, or expiry tests.
4. If S4 overruns, use buffer for SSLCommerz validation/dedupe debugging; do not trust return URLs as a shortcut.
5. If S5 overruns, deploy a preview first and complete the deployed smoke test before final sign-off.
6. Any scope change requires updating `SRS.md`, `docs/02-requirements.md`, and the affected planning documents before code is written.
