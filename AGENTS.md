# Project Instructions — Railway Ticket Booking System

## Scope and documentation

- Read only the approved documentation relevant to the current task.
- The latest explicitly approved project decision takes precedence over superseded statements in older documentation. Report unresolved conflicts instead of making assumptions.
- Use `docs/02-requirements.md` and `docs/03-mvp-scope.md` for requirements, scope, and acceptance expectations.
- Use `docs/05-architecture.md` and `docs/06-api-documentation.md` for established architecture and API contracts.
- Use `docs/database-design/` as the source of truth for all database decisions.
- Reference detailed documentation instead of duplicating schemas, indexes, state machines, payment flows, or recovery procedures here.
- Files under `docs/project-planning/` are proposed for approval and are supporting material only. Their acceptance criteria must not be treated as approved requirements until explicitly approved, and they must not override authoritative documents.

## Architecture and domain boundaries

- Current approved direction: Next.js frontend in `web/`; JavaScript or TypeScript must be decided before frontend implementation.
- Backend: Express.js with TypeScript in `api/`.
- Other approved technologies: MongoDB Atlas, Better Auth, SSLCommerz sandbox, and Nodemailer with SMTP.
- Deployment: one Vercel project, with the Express API deployed through Vercel Functions under `/api`.
- Preserve frontend/backend separation and the domain boundaries expressed in `docs/06-api-documentation.md`: auth, catalogue, search and availability, holds and bookings, payments, and admin.
- Do not invent requirements, change approved technologies, or make architectural decisions without explicit approval.
- `docs/05-architecture.md` and `docs/03-mvp-scope.md` now match the approved Next.js, Express TypeScript, and single-Vercel direction; use the precedence rule above for any remaining older statements.

## Database and booking consistency

- MongoDB is the source of truth for seat availability. Frontend state is display-only and never authoritative.
- `docs/database-design/01-collection-design.md` through `docs/database-design/05-sample-documents.md` are authoritative for collections, indexes, relationships, state transitions, payment handling, and recovery.
- Preserve atomic seat ownership and approved booking state transitions through conditional database updates, idempotency, and approved recovery mechanisms only.
- Only SSLCommerz Order Validation API-validated payment data may confirm a booking. The backend `/api/v1/payments/success` callback may trigger validation/confirmation, and `/api/v1/payments/ipn` remains a supported fallback; both must use the same idempotent validation-and-confirmation flow (preserve existing processing-lease and conditional-update concurrency protection so simultaneous callbacks cannot double-confirm or allocate seats twice). Never confirm from callback/redirect data alone.
- Prevent duplicate payment processing and preserve payment idempotency.
- Follow the approved no-transaction, no-TTL, no-`cleanupAfter`, lazy-expiry design.
- Do not introduce Redis, queues, cron jobs, workers, or other background-job infrastructure in the MVP.

## Security

- Enforce authentication and role-based authorization on the server.
- Never trust client-supplied roles, booking ownership, payment status, or seat availability.
- Validate all sensitive operations on the backend.
- Protect secrets with environment variables.
- Never expose secrets in source code, logs, or client responses.

## Implementation quality

- Every feature must have clear acceptance criteria before implementation. Use the acceptance statements in `docs/02-requirements.md`; treat criteria in `docs/project-planning/02-acceptance-criteria.md` as supporting material until explicitly approved.
- Every implemented feature must include appropriate tests.
- Follow existing code conventions and domain boundaries.
- Avoid unnecessary abstractions and dependencies.

## Change control

- Ask for explicit approval before architectural changes, new dependencies, technology changes, or changes to approved database decisions.
- Ask for explicit approval before destructive operations, including deleting, overwriting, or moving existing files.
- Preserve existing files unless the task explicitly authorizes changes.
- Do not modify approved engineering documentation unless explicitly instructed.
- Do not initialize frameworks, generate application code, create schemas/models, or configure deployment unless explicitly instructed.

## Communication

- Keep responses, explanations, and implementation plans concise.
- Reference detailed approved documentation instead of copying it into conversation or code comments.
- Report blockers, assumptions, and conflicts clearly.
- Do not claim implementation or tests are complete unless they have actually been performed.
