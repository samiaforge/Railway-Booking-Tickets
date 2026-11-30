# Application Design Prompt Playbook — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 30 November 2026 |
| Status | Documentation-only design aid; not approved requirements |
| Purpose | Step-by-step prompts to turn the approved docs into an implementation-ready design |
| Scope | Design prompts only. No application code is produced by these prompts. |

## How to use

1. Run the steps in order.
2. Start every prompt with the **Master context** block below.
3. Stop at any decision gate and ask for explicit approval before continuing.
4. Output design artifacts only: markdown tables, ASCII diagrams, screen specs, token sheets, and test plans.
5. Do not create or modify application code, dependencies, framework config, schemas, models, routes, deployment config, or approved engineering documentation while running these prompts.

---

## Master context — prepend to every prompt

```text
You are acting only as a design assistant. Do not write application code, create
package.json, install dependencies, initialize frameworks, create schemas/models,
configure deployment, or change approved engineering documentation.

Follow the root AGENTS.md.

Source of truth:
- docs/02-requirements.md
- docs/03-mvp-scope.md
- docs/05-architecture.md
- docs/06-api-documentation.md
- docs/database-design/01-collection-design.md through 05-sample-documents.md

Supporting material only, never overriding the above:
- docs/project-planning/*

Precedence rule:
The latest explicitly approved project decision takes precedence over superseded
statements in older documentation. Report unresolved conflicts instead of making
assumptions or silently choosing one side.

Approved direction:
- Next.js frontend in web/; JavaScript or TypeScript must be decided before implementation.
- Express.js with TypeScript backend in api/.
- MongoDB Atlas, Better Auth, SSLCommerz sandbox, Nodemailer with SMTP.
- One Vercel project, with the Express API deployed through Vercel Functions under /api.
- Domain boundaries: auth, catalogue, search and availability, holds and bookings, payments, admin.

Hard limits:
- MongoDB is the only source of truth for seat availability.
- No transactions, no TTL index, no cleanupAfter field.
- No Redis, queues, cron jobs, workers, or other background-job infrastructure in MVP.
- SSLCommerz IPN plus the Order Validation API is the sole payment confirmation authority.
- Browser redirects never confirm payment.
- No card fields, no real money, no real railway affiliation.
- Fictional railway data and sandbox payments only.
```

---

## Step 1 — Establish the source set and conflict register

**Read:** `AGENTS.md`, `docs/02-requirements.md`, `docs/03-mvp-scope.md`, `docs/05-architecture.md`, `docs/06-api-documentation.md`, `docs/database-design/`.

**Prompt:**

```text
Using the master context, list the current source-of-truth documents and the
supporting-only documents. Identify any statement in those documents that still
conflicts with the approved stack, deployment model, or database decisions.

For each conflict:
- cite the file and section;
- state the conflicting statement;
- state which approved rule or document takes precedence;
- state whether it is resolved or still needs approval.

Do not edit any file. Output a conflict register only.
```

**Expected output:** A short conflict register with explicit “resolved” or “needs approval” status.

---

## Step 2 — Restate the MVP product boundary

**Read:** `docs/02-requirements.md`, `docs/03-mvp-scope.md`.

**Prompt:**

```text
Summarize the MVP as:
1. product goal in one sentence;
2. user roles and what each may do;
3. the P0 feature list by ID and name;
4. explicit non-goals and deferred items;
5. the acceptance expectations that define success.

Use only the approved requirements and scope documents. Do not add features,
infer architecture decisions, or treat proposed planning criteria as approved.
```

**Expected output:** One-page product boundary brief.

---

## Step 3 — Decision gate: frontend language

**Read:** `AGENTS.md`, `docs/05-architecture.md`, `docs/03-mvp-scope.md`.

**Prompt:**

```text
The approved frontend is Next.js in web/, but the JavaScript versus TypeScript
choice is still pending. Compare the two options against:
- beginner maintainability;
- API contract safety with the Express TypeScript backend;
- testability and refactoring cost;
- the project's documented skill assumptions.

Recommend one option, list the tradeoffs, and ask for explicit approval before
treating it as decided. Do not create config files or application code.
```

**Expected output:** A recommendation with tradeoffs and an explicit approval question. **Do not proceed to implementation prompts until this is approved.**

---

## Step 4 — Map domain modules to API boundaries

**Read:** `docs/06-api-documentation.md`, `docs/05-architecture.md`.

**Prompt:**

```text
Map the API domain boundaries from docs/06-api-documentation.md into a design
table with these columns:

Domain module | Responsibility | Public operations | Protected operations | Data owned | Trust boundary notes

Cover exactly: auth, catalogue, search and availability, holds and bookings,
payments, and admin. Do not invent new modules or endpoints.
```

**Expected output:** Domain-boundary table that preserves frontend/backend separation.

---

## Step 5 — Design brief for data and consistency

**Read:** All files in `docs/database-design/`.

**Prompt:**

```text
Produce a data-model design brief by referencing docs/database-design only.

Cover, by name rather than by copying full schemas:
- collection groups and their responsibilities;
- authoritative seat ownership fields;
- approved indexes, including the resolved unique partial index configuration
  for bookingReference and validationId;
- approved state transitions and confirmation phases;
- payment confirmation authority and idempotency keys;
- lazy expiry, rollback, lease reclaim, and crash recovery mechanisms;
- the documented email retry values EMAIL_MAX_ATTEMPTS = 3 and
  EMAIL_LEASE_MS = 60000 ms.

Do not reproduce full schemas, indexes, state machines, or recovery procedures.
Reference the source documents instead.
```

**Expected output:** A reference-based consistency brief, not a duplicate database spec.

---

## Step 6 — Design end-to-end user flows

**Read:** `docs/06-api-documentation.md`, `docs/database-design/04-booking-and-seat-reservation-logic.md`.

**Prompt:**

```text
Draft text or ASCII flow diagrams for:
1. public trip search and seat viewing;
2. registration and JWT retrieval;
3. seat hold creation;
4. checkout session creation and hosted-page redirect;
5. IPN receipt, Order Validation API call, and confirmation;
6. browser return URL handling;
7. digital ticket and booking history;
8. confirmation email attempt;
9. lazy expiry on a later API request;
10. admin catalogue setup and staff read-only booking views.

Annotate each flow with the trust boundary: browser, Next.js client, Express API,
SSLCommerz, MongoDB, or SMTP. Do not redefine payment confirmation rules.
```

**Expected output:** Flow diagrams with trust annotations.

---

## Step 7 — Information architecture and screen inventory

**Read:** `docs/03-mvp-scope.md`, `docs/05-architecture.md`, `docs/07-uiux-design.md`.

**Prompt:**

```text
Define the Next.js application's information architecture and screen inventory.
For each screen or route group, provide:

Screen/route | Primary user | Entry point | Main content | Primary action | Success state | Error/empty states | Data source

Include at minimum:
- public search results;
- 10x10 seat availability grid;
- login and registration;
- named-passenger form and hold summary;
- payment redirect/return status page;
- digital ticket and booking history;
- admin station/route/train/schedule/trip management;
- operator/admin read-only booking views;
- expired, failed, cancelled, and exception states.

Include the persistent fictional-data banner and sandbox-payment notice.
Do not write component code.
```

**Expected output:** Screen inventory and route map.

---

## Step 8 — Visual system design

**If available, invoke the `frontend-design` skill for this step.**

**Read:** `docs/07-uiux-design.md`, `docs/03-mvp-scope.md`, and the Step 7 screen inventory.

**Prompt:**

```text
Design a distinct visual system for this fictional railway ticket booking demo.
Ground it in railway vernacular such as timetables, platform boards, route
diagrams, and ticket stubs, but do not copy real railway branding.

Avoid generic defaults: identical rounded-card dashboards, all-caps eyebrow
labels, middle-dot meta strings, warm-cream-plus-serif-plus-terracotta styling,
near-black-with-acid-accent styling, and decorative gradient washes.

Output:
1. a 4-6 colour palette with named hex values and roles;
2. one or two typefaces with clear roles and a concise type scale;
3. a layout concept in one sentence plus one ASCII wireframe for the search/seat screen;
4. alignment guidance;
5. principles that make this design specific to this product;
6. a short self-critique that names any generic default you removed and why.

Spend the visual boldness in one memorable element and keep the rest disciplined.
Output a token sheet and design rationale only, not code.
```

**Expected output:** Visual token sheet, layout wireframe, and critique.

---

## Step 9 — Core screen specifications

**Read:** Step 7 inventory and Step 8 token sheet.

**Prompt:**

```text
Write screen specifications for every screen in the Step 7 inventory. For each:
- purpose in one sentence;
- content hierarchy;
- actions and disabled states;
- validation and error messages;
- loading, empty, expired, failed, and success states;
- keyboard and screen-reader considerations;
- responsive behaviour down to mobile;
- which approved flow from Step 6 it supports.

Use plain, action-oriented copy. Name things as users understand them, not as
the system implements them. Do not write code.
```

**Expected output:** Screen-by-screen design specifications.

---

## Step 10 — Component and interaction system

**Read:** Step 8 token sheet and Step 9 screen specs.

**Prompt:**

```text
Define the reusable UI component inventory and interaction rules.

Cover at minimum:
- seat states: available, held, booked, selected, expired;
- booking and payment status badges;
- forms for named passenger, auth, and catalogue fields;
- tables and read-only views for staff;
- focus visibility, keyboard navigation, reduced motion, and colour contrast;
- action naming and error-message vocabulary;
- empty states as invitations to act, not mood text.

Keep action names consistent across screens. Do not write component code.
```

**Expected output:** Component inventory, interaction rules, and copy guide.

---

## Step 11 — Backend boundaries and environment contract

**Read:** `docs/05-architecture.md`, `docs/06-api-documentation.md`, `docs/database-design/`.

**Prompt:**

```text
Design the backend implementation boundaries and environment contract.

Provide:
1. suggested api/ module groupings by domain, without writing code;
2. shared concerns such as auth middleware, validation, error formatting,
   logging, and database access;
3. environment variable names and purposes from docs/05-architecture.md;
4. the documented values EMAIL_MAX_ATTEMPTS = 3 and EMAIL_LEASE_MS = 60000 ms;
5. secret-handling rules;
6. explicit note that no queue, worker, cron, Redis, or second Vercel project
   is introduced.

Do not create files, install dependencies, or configure deployment.
```

**Expected output:** Backend design boundary table and environment contract.

---

## Step 12 — Test strategy and acceptance traceability

**Read:** `docs/02-requirements.md`, `docs/project-planning/02-acceptance-criteria.md`.

**Prompt:**

```text
Design a test strategy for the P0 features.

For each feature or high-risk rule, list:
- test intent;
- level: unit, integration, or end-to-end;
- risk being protected;
- linked acceptance statement ID from docs/02-requirements.md;
- any supporting criterion ID from docs/project-planning/02-acceptance-criteria.md,
  clearly marked as proposed until approved.

Prioritize role enforcement, atomic seat ownership, hold expiry, IPN validation,
payment idempotency, and no-card-field checks. Do not write test code.
```

**Expected output:** Test strategy matrix with traceability.

---

## Step 13 — Final design review and approval packet

**Read:** All outputs from Steps 1–12 and `AGENTS.md`.

**Prompt:**

```text
Produce the final design review packet.

Include:
1. a summary of design decisions made;
2. decisions still pending explicit approval, especially the frontend language;
3. unresolved documentation conflicts reported in Step 1;
4. a checklist proving the design respects AGENTS.md and the approved docs;
5. a go/no-go recommendation for starting implementation;
6. the exact approvals still required before code may be written.

Do not claim implementation or tests are complete. Do not begin implementation.
```

**Expected output:** Approval packet with a clear go/no-go status.

---

## Final reminder

These prompts are for design documentation only. Implementation must not begin until the frontend language decision and any other flagged conflicts are explicitly approved, and all outputs are checked against `AGENTS.md` and the approved documentation set.
