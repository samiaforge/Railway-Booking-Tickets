# Stage 03 — Definition of Ready, Definition of Done, and GitHub Project Structure

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Proposed for approval |
| Source | `docs/project-planning/01-use-case-specifications.md`; `02-acceptance-criteria.md`; `03-requirement-traceability.md`; `04-product-backlog.md`; `05-sprint-and-milestone-plan.md` |
| Scope | Planning and governance only. No GitHub issue, project board, repository change, or application code has been created. |
| Payment note | Use SSLCommerz sandbox hosted checkout and backend IPN validation only. Stripe is removed. |

This document defines how the approved backlog will be tracked during implementation. It must be approved together with the other Stage 03 documents before any board or issue is created.

---

## 1. Definition of Ready (DoR)

A story or task may move from **Backlog** to **Ready** only when every applicable item below is true.

### 1.1 Story-level DoR checklist

- [ ] The requirement is understood and linked to `SRS.md` v3.0 / `docs/02-requirements.md` v3.0.
- [ ] The parent Epic ID is present and valid (`EPIC-01`–`EPIC-10`).
- [ ] The story ID is present and valid (`US-01`–`US-29`).
- [ ] The story is written as: “As a [role], I want [functionality], so that [benefit].”
- [ ] The related use case is documented in `01-use-case-specifications.md`, or the story is explicitly marked as foundation/governance with `N/A`.
- [ ] Acceptance criteria are testable and use Given-When-Then where behavior is involved.
- [ ] Acceptance criterion IDs are listed (`AC-UC-##-##`) and map to a test case (`TC-UC-##`).
- [ ] Dependencies are identified and either already Done or scheduled earlier in the sprint plan.
- [ ] Task scope is clear; every task has an outcome and a “done when” condition.
- [ ] Work type is identified: Frontend, Backend, Database, Integration, Testing, Deployment, or Planning.
- [ ] Effort is estimated in hours and fits the sprint capacity.
- [ ] Technical risk is marked where relevant, especially for auth, concurrency, expiry, IPN, and deployment.
- [ ] No blocking product decision is unresolved.
- [ ] The story is not out of MVP scope. No cancellation, refund, waitlist, RAC, quota, class, staff booking write, capacity edit, card field, live credential, real money, tracking, mobile app, advanced analytics, or external railway integration item may enter Ready.
- [ ] The board fields are filled: Status, Priority, Epic, Sprint, Milestone, Estimate, Work type, Feature area, Use case, AC IDs, Test case, Dependencies.

### 1.2 Task-level DoR checklist

- [ ] The task ID is present and valid (`TASK-001`–`TASK-060`).
- [ ] The parent story ID is linked.
- [ ] The expected outcome is written in observable terms.
- [ ] The “done when” condition is testable.
- [ ] Estimate is present and reasonable for one beginner developer.
- [ ] Required design/API/database reference is linked where relevant.
- [ ] Dependencies are listed.
- [ ] Subtasks are used only when they add clarity.

### 1.3 DoR gate owner

The developer checks DoR before sprint planning. A mentor, if available, reviews DoR for P0 safety stories: US-06, US-13, US-15, US-21, US-27, and US-28.

---

## 2. Definition of Done (DoD)

A story may move to **Done** only when every applicable item below is true.

### 2.1 Story-level DoD checklist

- [ ] Implementation is complete for every linked task.
- [ ] All linked acceptance criteria pass.
- [ ] Relevant `TC-UC-##` test cases pass and have dated evidence.
- [ ] Happy path and at least one failure/validation case are demonstrated.
- [ ] API errors use the agreed `{ error: { code, message } }` shape.
- [ ] Server-side role and ownership checks are present where the story touches protected data.
- [ ] Error handling, logging, and retry-safe behavior are implemented where relevant.
- [ ] No secret, password, card detail, live credential, or full identity number is hard-coded or logged.
- [ ] State changes log actor, action, entity, and timestamp.
- [ ] No out-of-scope feature was added to make the story easier.
- [ ] Relevant documentation is updated: planning doc, API doc, database doc, architecture doc, or README as needed.
- [ ] Changes are committed to Git with a clear message on a feature branch.
- [ ] Remote push or pull request is created only when the user permits it.
- [ ] The running app demonstrates the behavior once.
- [ ] The GitHub issue is linked to its Epic, story, sprint, milestone, and test evidence.
- [ ] Board status is changed to `Done` only after all of the above are true.

### 2.2 Task-level DoD checklist

- [ ] The stated outcome exists.
- [ ] The “done when” condition passes.
- [ ] Local check or test evidence is attached.
- [ ] Any changed file is committed.
- [ ] The parent story checklist item is checked.

### 2.3 Special DoD additions by area

| Area | Additional requirement before Done |
| --- | --- |
| Authentication/Roles | Public signup cannot create staff; wrong role returns denied; JWT/session behavior verified. |
| Seat hold | All-or-none hold; concurrent last-seat test; 10-minute server expiry; hold-ID-scoped release. |
| Payment | Order Validation API used; `VALID`/`VALIDATED` only; BDT amount, transaction ID, and currency matched; `val_id` deduplicated; return URL never confirms. |
| Ticket/History | Reference unique; buyer/passenger distinction visible; Passenger cannot open another Passenger's booking. |
| Email | One attempt per confirmed booking; content matches booking; failure logged without un-confirming. |
| Staff views | Read-only only; no booking write, cancel, refund, or capacity control exists. |
| Deployment | Health/auth endpoints, public flow, sandbox payment, CORS, SMTP, and secret audit pass on deployed URLs. |

### 2.4 DoD does not mean

- “It works on my machine” without test evidence.
- “The gateway returned success” without backend IPN validation.
- “The email function ran” without checking status and content.
- “The UI hides the button” without server-side enforcement.
- “The task is committed” without the linked story's acceptance criteria passing.

---

## 3. Recommended GitHub Projects structure

**Recommendation:** Use one GitHub Project board named **Railway MVP — Approved Stage 03 Plan**.

Create it only after the user approves these documents. Stage 03 contains instructions and templates only.

### 3.1 Issue model

| Item | GitHub representation | ID convention | Notes |
| --- | --- | --- | --- |
| Epic | Issue | `EPIC-01`–`EPIC-10` in title | Use label `epic`. Link child stories in the body. |
| User story | Issue | `US-01`–`US-29` in title | Use label `user-story`. Link parent Epic and use-case/AC IDs. |
| Task | Story issue checklist by default; linked issue only if it needs its own discussion | `TASK-001`–`TASK-060` | Checklist preserves the one-developer workflow and avoids issue clutter. |
| Subtask | Nested checklist line under task | `SUB-###-A` style | Local checklist only; not a traceability ID. |
| Bug | Issue | `BUG-###` | Link the failing story, AC ID, and sprint. |
| Spike | Issue | `SPIKE-###` | Time-boxed research; never counts as delivered product behavior. |

### 3.2 Project fields

| Field | Type | Allowed values / format |
| --- | --- | --- |
| Status | Single select | `Backlog`, `Ready`, `In Progress`, `In Review`, `Testing`, `Done` |
| Priority | Single select | `P0`, `P1`, `P2` |
| Epic | Single select | `EPIC-01` … `EPIC-10` |
| Sprint | Iteration | `S1` Weeks 1–2, `S2` Weeks 3–4, `S3` Weeks 5–6, `S4` Weeks 7–8, `S5` Weeks 9–10 |
| Milestone | GitHub Milestone | `M1`–`M6` |
| Estimate | Number | Hours from `04-product-backlog.md` |
| Work type | Single select | `Frontend`, `Backend`, `Database`, `Integration`, `Testing`, `Deployment`, `Planning` |
| Feature area | Single select | `foundation`, `auth`, `catalogue`, `search`, `seats`, `booking`, `payment`, `ticket`, `email`, `staff`, `testing`, `deployment`, `governance` |
| Use case | Text | `UC-##` list or `N/A` |
| AC IDs | Text | `AC-UC-##-##` list |
| Test case | Text | `TC-UC-##` list or `N/A` |
| Dependencies | Text | Story/task IDs or external dependency names |
| Risk | Single select | `Low`, `Medium`, `High`, `Very High`, `N/A` |
| Evidence | Text/URL | Test run, screenshot, deployed URL, or log reference |

### 3.3 Status definitions

| Status | Meaning | Exit condition |
| --- | --- | --- |
| Backlog | Identified but not ready. | DoR checklist complete. |
| Ready | DoR passed; eligible for sprint planning. | Selected into a sprint and work starts. |
| In Progress | Actively being built. | Implementation complete and self-check passed. |
| In Review | Code/change is being reviewed by developer or mentor. | Review notes resolved. |
| Testing | Acceptance criteria and test cases are being executed. | All linked tests pass with evidence. |
| Done | DoD passed. | No reopened defect; issue closed. |

**WIP limit:** one item in `In Progress` and one in `In Review` at a time. This matches the one-developer constraint.

### 3.4 Labels

| Group | Labels |
| --- | --- |
| Item type | `epic`, `user-story`, `task`, `bug`, `spike` |
| Priority | `P0`, `P1`, `P2` |
| Work type | `frontend`, `backend`, `database`, `integration`, `testing`, `deployment`, `planning` |
| Feature area | `area/foundation`, `area/auth`, `area/catalogue`, `area/search`, `area/seats`, `area/booking`, `area/payment`, `area/ticket`, `area/email`, `area/staff`, `area/testing`, `area/deployment`, `area/governance` |
| Sprint | `sprint-1`, `sprint-2`, `sprint-3`, `sprint-4`, `sprint-5` |
| Risk/safety | `security`, `concurrency`, `expiry`, `SSLCommerz`, `no-refund`, `blocked`, `needs-review` |
| Scope guardrail | `out-of-scope-do-not-start`, `needs-srs-update` |

### 3.5 Milestones

| Milestone | Due | Linked stories |
| --- | --- | --- |
| M1 Project Foundation Ready | Week 1 | US-01, US-02 |
| M2 Authentication and Role Management Complete | Week 2 | US-03–US-06 |
| M3 Train Catalogue and Search Complete | Week 4 | US-07–US-11 |
| M4 Seat Selection and Booking Ready for Payment | Week 6 | US-12–US-16, US-20 |
| M5 SSLCommerz Test Mode and Email Integration Complete | Week 9 | US-17–US-19, US-21–US-26 |
| M6 Testing and Deployment Complete | Week 10 | US-27–US-29 |

> The Stage 03 brief used the stale name “Stripe Test Mode.” M5 uses the approved SSLCommerz sandbox name.

### 3.6 Recommended views

| View | Filter | Purpose |
| --- | --- | --- |
| Sprint Board | Sprint = current; group by Status | Daily execution, WIP-limited. |
| Backlog by Epic | Status = Backlog; group by Epic | See unready work without starting it. |
| Milestone M1–M6 | Group by Milestone | Check delivery commitments. |
| Safety and Payment | Label in `security`, `concurrency`, `expiry`, `SSLCommerz`, `no-refund` | Review release blockers. |
| Test Coverage | Field Test case is not empty; group by Use case | Confirm traceability. |
| Done Evidence | Status = Done; show Evidence field | Audit test/demo proof. |

### 3.7 Optional automation

Keep automation simple because there is one developer:

- When a pull request is linked to an issue, move the issue to `In Review`.
- When a pull request is merged, move the issue to `Testing`, not `Done`.
- Move to `Done` only after the DoD checklist and evidence are recorded.
- Do not auto-close issues from commit messages.

---

## 4. Example issue templates

These are templates only. Do not create issues during Stage 03.

### 4.1 Epic issue template

```markdown
## Epic
EPIC-## — [Epic name]

## Purpose
[Why this epic exists in the approved MVP.]

## Source
- SRS.md v3.0
- docs/02-requirements.md v3.0
- docs/project-planning/03-requirement-traceability.md

## Child stories
- [ ] US-## — [title]
- [ ] US-## — [title]

## Related use cases
UC-##, UC-##

## Milestone
M# — [name]

## Done when
- [ ] All child stories are Done.
- [ ] All linked test cases pass.
- [ ] No out-of-scope work was added.
```

### 4.2 User story issue template

```markdown
## Story
US-## — [short title]

**Parent epic:** EPIC-##
**Use cases:** UC-##, UC-## or N/A
**Acceptance criteria:** AC-UC-##-##, AC-UC-##-##
**Test cases:** TC-UC-## or N/A
**Priority:** P0 / P1
**Estimate:** # h
**Dependencies:** US-##, TASK-###, or external name
**Risk:** Low / Medium / High / Very High
**Sprint:** S#
**Milestone:** M#

## User story
As a [role], I want [functionality], so that [benefit].

## Tasks
- [ ] TASK-### — [task title] ([work type], # h)
- [ ] TASK-### — [task title] ([work type], # h)

## DoR
- [ ] Requirement understood and linked
- [ ] Use case documented or marked N/A
- [ ] AC are testable
- [ ] Dependencies identified
- [ ] Task scope clear
- [ ] Estimate present
- [ ] Test case identified
- [ ] No blocking decision open

## DoD
- [ ] Tasks complete
- [ ] AC pass
- [ ] Tests pass with evidence
- [ ] Error handling implemented
- [ ] Role/ownership checks verified where relevant
- [ ] Docs updated
- [ ] Committed to Git
- [ ] Demo evidence attached

## Evidence
[Link test output, screenshot, or deployed URL.]
```

### 4.3 Task issue template

Use only when a task needs its own discussion; otherwise keep it as a story checklist item.

```markdown
## Task
TASK-### — [task title]

**Parent story:** US-##
**Work type:** Frontend / Backend / Database / Integration / Testing / Deployment / Planning
**Estimate:** # h
**Risk:** Low / Medium / High / Very High
**Dependencies:** TASK-###, US-##, or external name

## Outcome
[Observable result.]

## Done when
- [ ] [Testable completion condition.]
- [ ] [Local check or test evidence attached.]

## Subtasks
- [ ] SUB-###-A — [optional small step]
- [ ] SUB-###-B — [optional small step]

## References
- Use case: UC-## or N/A
- Acceptance criteria: AC-UC-##-##
- Design: docs/0#-[file].md
```

### 4.4 Bug issue template

```markdown
## Bug
BUG-### — [short title]

**Failing story:** US-##
**Failing AC:** AC-UC-##-##
**Test case:** TC-UC-##
**Severity:** P0 / P1 / P2
**Sprint:** S#

## Steps to reproduce
1. [Step]
2. [Step]
3. [Step]

## Expected
[Expected behavior from the acceptance criterion.]

## Actual
[Observed behavior.]

## Evidence
[Screenshot, log, or test output.]

## Fix done when
- [ ] Acceptance criterion passes again.
- [ ] Regression test added or updated.
- [ ] Parent story remains DoD-compliant.
```

---

## 5. Instructions for creating the board after approval

1. **Get explicit approval** of all six Stage 03 documents. Do not create issues before this.
2. Create the GitHub Project named **Railway MVP — Approved Stage 03 Plan**.
3. Add the fields listed in Section 3.2. Use iteration dates matching Weeks 1–10.
4. Add the statuses listed in Section 3.3 in order: `Backlog` → `Ready` → `In Progress` → `In Review` → `Testing` → `Done`.
5. Add the labels in Section 3.4. Keep names lowercase and consistent.
6. Create milestones M1–M6 with Week-based due dates from Section 3.5.
7. Create the views in Section 3.6.
8. Create Epic issues `EPIC-01`–`EPIC-10` first using the Epic template.
9. Create User Story issues `US-01`–`US-29` using the Story template and link each to its Epic.
10. Add tasks as story checklists from `04-product-backlog.md`. Create separate task issues only for high-risk tasks that need discussion.
11. Set WIP limits: one `In Progress`, one `In Review`.
12. Set every story initially to `Backlog`. Move to `Ready` only after DoR passes.
13. Do not mark `US-29` Done until the board and templates actually exist.
14. Record the board URL in the project README after creation.

---

## 6. Current status of this document

- The board structure above is a recommendation only.
- No GitHub issue, milestone, label, project board, commit, push, or repository modification has been created for it.
- Implementation remains blocked until the user approves the Stage 03 planning documents.
