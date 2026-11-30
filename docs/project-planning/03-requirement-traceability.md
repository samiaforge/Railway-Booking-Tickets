# Stage 03 — Requirement Traceability Matrix

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Proposed for approval |
| Source | `SRS.md` v3.0; `docs/project-planning/01-use-case-specifications.md`; `docs/project-planning/02-acceptance-criteria.md` |
| Rule | Every approved MVP requirement must have at least one use case, acceptance criterion, backlog item, task, and test case. |

---

## 1. ID catalogs

### 1.1 Epics

| Epic | Name |
| --- | --- |
| EPIC-01 | Project Foundation |
| EPIC-02 | Authentication and Role Management |
| EPIC-03 | Railway Catalogue Management |
| EPIC-04 | Train Search and Availability |
| EPIC-05 | Seat Selection and Reservation |
| EPIC-06 | Booking Management |
| EPIC-07 | SSLCommerz Payment Integration |
| EPIC-08 | Digital Tickets and Booking History |
| EPIC-09 | Email Notifications |
| EPIC-10 | Testing and Deployment |

### 1.2 User stories

| Story | Epic | Related use case IDs | Title |
| --- | --- | --- | --- |
| US-01 | EPIC-01 | N/A | Developer project skeleton |
| US-02 | EPIC-01 | N/A | Seed data and indexes |
| US-03 | EPIC-02 | UC-01 | Register passenger account |
| US-04 | EPIC-02 | UC-02 | Log in and obtain role-scoped access |
| US-05 | EPIC-02 | UC-20 | Manage users and roles |
| US-06 | EPIC-02 | UC-02 | Enforce role guards |
| US-07 | EPIC-03 | UC-19 | Manage stations and routes |
| US-08 | EPIC-03 | UC-16 | Create train with fixed fare |
| US-09 | EPIC-03 | UC-17 | Manage schedules and generate trips |
| US-10 | EPIC-04 | UC-03 | Search scheduled trains |
| US-11 | EPIC-04 | UC-04 | View seat availability |
| US-12 | EPIC-05 | UC-05 | Select seats |
| US-13 | EPIC-05 | UC-07 | Hold seats |
| US-14 | EPIC-05 | UC-06, UC-07 | Enter passenger details and create pending booking |
| US-15 | EPIC-05 | UC-04, UC-11 | Lazy hold expiry |
| US-16 | EPIC-06 | UC-08 | Initiate checkout |
| US-17 | EPIC-06 | UC-10, UC-12 | Confirm booking and generate ticket reference |
| US-18 | EPIC-06 | UC-11 | Handle payment failure, cancel, and expiry |
| US-19 | EPIC-06 | UC-21 | View exceptions |
| US-20 | EPIC-07 | UC-09 | Hosted checkout redirect |
| US-21 | EPIC-07 | UC-10, UC-22 | Validate IPN and deduplicate notifications |
| US-22 | EPIC-08 | UC-12, UC-14 | Digital ticket |
| US-23 | EPIC-08 | UC-15 | Booking history |
| US-24 | EPIC-08 | UC-18 | Staff booking visibility |
| US-25 | EPIC-09 | UC-13 | Confirmation email |
| US-26 | EPIC-09 | UC-13 | Email failure handling |
| US-27 | EPIC-10 | All | Automated and manual tests |
| US-28 | EPIC-10 | All | Deployment and smoke test |
| US-29 | EPIC-10 | N/A | GitHub project board and governance |

### 1.3 Task catalog

| Task | Outcome | Work type |
| --- | --- | --- |
| TASK-001 | Repository folder structure created | Frontend/Backend |
| TASK-002 | `.env.example` created with placeholders | Backend |
| TASK-003 | Fictional-data banner rendered | Frontend |
| TASK-004 | MongoDB Atlas connection configured | Backend/Database |
| TASK-005 | Seed dataset created | Database |
| TASK-006 | Unique indexes created | Database |
| TASK-007 | Registration form built | Frontend |
| TASK-008 | Better Auth sign-up configured | Backend/Integration |
| TASK-009 | Login form built | Frontend |
| TASK-010 | JWT retrieval after login | Frontend/Integration |
| TASK-011 | Auth session tests written | Testing |
| TASK-012 | Admin user list UI built | Frontend |
| TASK-013 | Better Auth role-change API used | Backend/Integration |
| TASK-014 | Role enforcement tests written | Testing |
| TASK-015 | Role middleware implemented | Backend |
| TASK-016 | Auth guard wired into protected routes | Backend |
| TASK-017 | Station API implemented | Backend |
| TASK-018 | Route API implemented | Backend |
| TASK-019 | Admin catalogue UI built | Frontend |
| TASK-020 | Train and fare API implemented | Backend |
| TASK-021 | Train management UI built | Frontend |
| TASK-022 | Schedule API implemented | Backend |
| TASK-023 | Trip generation API implemented | Backend |
| TASK-024 | 100-seat creation implemented | Backend/Database |
| TASK-025 | Schedule and trip UI built | Frontend |
| TASK-026 | Search API implemented | Backend |
| TASK-027 | Search UI built | Frontend |
| TASK-028 | Seat availability API implemented | Backend |
| TASK-029 | Public seat grid built | Frontend |
| TASK-030 | Seat selection UI built | Frontend |
| TASK-031 | Atomic hold API implemented | Backend/Database |
| TASK-032 | Partial-hold rollback implemented | Backend |
| TASK-033 | Hold expiry configuration added | Backend |
| TASK-034 | Named passenger form built | Frontend |
| TASK-035 | Pending booking creation implemented | Backend |
| TASK-036 | Lazy cleanup service implemented | Backend |
| TASK-037 | Lazy expiry tests written | Testing |
| TASK-038 | Checkout session API implemented | Backend/Integration |
| TASK-039 | Confirmation service implemented | Backend |
| TASK-040 | Booking reference generator implemented | Backend |
| TASK-041 | Ticket data view implemented | Backend/Frontend |
| TASK-042 | Failure and cancel handling implemented | Backend |
| TASK-043 | Exceptions API and UI implemented | Backend/Frontend |
| TASK-044 | Gateway redirect UI implemented | Frontend |
| TASK-045 | IPN route implemented | Backend/Integration |
| TASK-046 | Order Validation API client implemented | Backend/Integration |
| TASK-047 | Validation-id deduplication implemented | Backend/Database |
| TASK-048 | Amount, transaction, and currency checks implemented | Backend |
| TASK-049 | Ticket page implemented | Frontend |
| TASK-050 | History API and UI implemented | Backend/Frontend |
| TASK-051 | Staff bookings API and UI implemented | Backend/Frontend |
| TASK-052 | SMTP client implemented | Backend/Integration |
| TASK-053 | Email template added | Backend |
| TASK-054 | Email status logging implemented | Backend |
| TASK-055 | Full automated test suite completed | Testing |
| TASK-056 | Vercel function configuration added | Backend/Deployment |
| TASK-057 | Environment variables configured | Deployment |
| TASK-058 | Deployed smoke test completed | Testing/Deployment |
| TASK-059 | GitHub project board structure documented | Planning |
| TASK-060 | DoR and DoD documented | Planning |

### 1.4 Test case catalog

| Test case | Covers acceptance criteria |
| --- | --- |
| TC-UC-01 | AC-UC-01-01–04 |
| TC-UC-02 | AC-UC-02-01–05 |
| TC-UC-03 | AC-UC-03-01–06 |
| TC-UC-04 | AC-UC-04-01–05 |
| TC-UC-05 | AC-UC-05-01–05 |
| TC-UC-06 | AC-UC-06-01–04 |
| TC-UC-07 | AC-UC-07-01–06 |
| TC-UC-08 | AC-UC-08-01–05 |
| TC-UC-09 | AC-UC-09-01–04 |
| TC-UC-10 | AC-UC-10-01–07 |
| TC-UC-11 | AC-UC-11-01–05 |
| TC-UC-12 | AC-UC-12-01–04 |
| TC-UC-13 | AC-UC-13-01–05 |
| TC-UC-14 | AC-UC-14-01–04 |
| TC-UC-15 | AC-UC-15-01–04 |
| TC-UC-16 | AC-UC-16-01–05 |
| TC-UC-17 | AC-UC-17-01–06 |
| TC-UC-18 | AC-UC-18-01–04 |
| TC-UC-19 | AC-UC-19-01–05 |
| TC-UC-20 | AC-UC-20-01–05 |
| TC-UC-21 | AC-UC-21-01–04 |
| TC-UC-22 | AC-UC-22-01–04 |

---

## 2. Traceability matrix

| Original Requirement ID | Use Case ID | Acceptance Criteria ID | Epic ID | User Story ID | Task ID | Test Case ID |
| --- | --- | --- | --- | --- | --- | --- |
| BR-001 | UC-03, UC-05, UC-07 | AC-UC-03-01, AC-UC-05-01, AC-UC-07-01 | EPIC-04, EPIC-05 | US-10, US-12, US-13 | TASK-026, TASK-027, TASK-030, TASK-031 | TC-UC-03, TC-UC-05, TC-UC-07 |
| BR-002 | UC-06 | AC-UC-06-01–02 | EPIC-05 | US-14 | TASK-034, TASK-035 | TC-UC-06 |
| BR-003 | UC-04, UC-05, UC-07, UC-17 | AC-UC-04-01, AC-UC-05-03, AC-UC-07-01, AC-UC-17-03 | EPIC-03, EPIC-04, EPIC-05 | US-09, US-11, US-12, US-13 | TASK-024, TASK-028, TASK-030, TASK-031 | TC-UC-04, TC-UC-05, TC-UC-07, TC-UC-17 |
| BR-004 | UC-05 | AC-UC-05-01–04 | EPIC-05 | US-12 | TASK-029, TASK-030 | TC-UC-05 |
| BR-005 | UC-08, UC-09, UC-10 | AC-UC-08-01–02, AC-UC-09-01, AC-UC-10-02 | EPIC-06, EPIC-07 | US-16, US-20, US-21 | TASK-038, TASK-044, TASK-046, TASK-048 | TC-UC-08, TC-UC-09, TC-UC-10 |
| BR-006 | UC-10, UC-11 | AC-UC-10-01–06, AC-UC-11-01–02 | EPIC-06, EPIC-07 | US-17, US-18, US-21 | TASK-039, TASK-042, TASK-045, TASK-046, TASK-048 | TC-UC-10, TC-UC-11 |
| BR-007 | UC-13, UC-14, UC-15 | AC-UC-13-01–02, AC-UC-14-01, AC-UC-15-02 | EPIC-08, EPIC-09 | US-22, US-23, US-25 | TASK-041, TASK-049, TASK-050, TASK-052, TASK-053 | TC-UC-13, TC-UC-14, TC-UC-15 |
| BR-008 | UC-01, UC-02, UC-20 | AC-UC-01-01–02, AC-UC-02-04, AC-UC-20-01–05 | EPIC-02 | US-03, US-04, US-05, US-06 | TASK-007, TASK-008, TASK-009, TASK-010, TASK-012, TASK-013, TASK-015 | TC-UC-01, TC-UC-02, TC-UC-20 |
| BR-009 | UC-16, UC-17, UC-19 | AC-UC-16-01, AC-UC-17-01, AC-UC-19-01–05 | EPIC-03 | US-07, US-08, US-09 | TASK-017, TASK-018, TASK-019, TASK-020, TASK-021, TASK-022, TASK-023 | TC-UC-16, TC-UC-17, TC-UC-19 |
| BR-010 | UC-18, UC-21 | AC-UC-18-01–03, AC-UC-21-01 | EPIC-06, EPIC-08 | US-19, US-24 | TASK-043, TASK-051 | TC-UC-18, TC-UC-21 |
| BR-011 | UC-07, UC-11, UC-18, UC-21 | AC-UC-07-05, AC-UC-11-05, AC-UC-18-03, AC-UC-21-02 | EPIC-05, EPIC-06, EPIC-08, EPIC-09 | US-13, US-15, US-18, US-19, US-24, US-25 | TASK-033, TASK-036, TASK-042, TASK-043, TASK-051, TASK-052 | TC-UC-07, TC-UC-11, TC-UC-18, TC-UC-21 |
| BR-012 | UC-13, UC-14, UC-15 | AC-UC-13-02, AC-UC-14-01, AC-UC-15-02 | EPIC-08, EPIC-09 | US-22, US-23, US-25 | TASK-041, TASK-049, TASK-050, TASK-053 | TC-UC-13, TC-UC-14, TC-UC-15 |
| BR-013 | UC-19, UC-20 | AC-UC-19-01–05, AC-UC-20-01–05 | EPIC-03 | US-05, US-07 | TASK-012, TASK-013, TASK-017, TASK-018, TASK-019 | TC-UC-19, TC-UC-20 |
| PERM-001 | UC-03 | AC-UC-03-01 | EPIC-04 | US-10 | TASK-026, TASK-027 | TC-UC-03 |
| PERM-002 | UC-04 | AC-UC-04-01–03 | EPIC-04 | US-11 | TASK-028, TASK-029 | TC-UC-04 |
| PERM-003 | UC-01 | AC-UC-01-01 | EPIC-02 | US-03 | TASK-007, TASK-008 | TC-UC-01 |
| PERM-004 | UC-02 | AC-UC-02-01–04 | EPIC-02 | US-04 | TASK-009, TASK-010, TASK-015, TASK-016 | TC-UC-02 |
| PERM-005 | UC-05, UC-07, UC-08 | AC-UC-05-01, AC-UC-07-06, AC-UC-08-01 | EPIC-05, EPIC-06 | US-12, US-13, US-16 | TASK-030, TASK-031, TASK-038 | TC-UC-05, TC-UC-07, TC-UC-08 |
| PERM-006 | UC-14, UC-15 | AC-UC-14-01, AC-UC-15-01 | EPIC-08 | US-22, US-23 | TASK-049, TASK-050 | TC-UC-14, TC-UC-15 |
| PERM-007 | UC-18 | AC-UC-18-01–04 | EPIC-08 | US-24 | TASK-051 | TC-UC-18 |
| PERM-008 | UC-16, UC-17 | AC-UC-16-01–05, AC-UC-17-01–06 | EPIC-03 | US-08, US-09 | TASK-020, TASK-021, TASK-022, TASK-023, TASK-024, TASK-025 | TC-UC-16, TC-UC-17 |
| PERM-009 | UC-19 | AC-UC-19-01–05 | EPIC-03 | US-07 | TASK-017, TASK-018, TASK-019 | TC-UC-19 |
| PERM-010 | UC-20 | AC-UC-20-01–05 | EPIC-02 | US-05 | TASK-012, TASK-013 | TC-UC-20 |
| PERM-011 | UC-16, UC-17 | AC-UC-16-05 | EPIC-03 | US-08, US-09 | TASK-020, TASK-023, TASK-024 | TC-UC-16, TC-UC-17 |
| PERM-012 | UC-18 | AC-UC-18-03 | EPIC-08 | US-24 | TASK-051 | TC-UC-18 |
| PERM-013 | UC-11, UC-18, UC-21 | AC-UC-11-05, AC-UC-18-03, AC-UC-21-02 | EPIC-06, EPIC-08 | US-18, US-19, US-24 | TASK-042, TASK-043, TASK-051 | TC-UC-11, TC-UC-18, TC-UC-21 |
| PERM-014 | UC-03, UC-18 | AC-UC-03-01, AC-UC-18-03 | EPIC-04, EPIC-08 | US-10, US-24 | TASK-026, TASK-051 | TC-UC-03, TC-UC-18 |
| PERM-015 | UC-10, UC-11, UC-21 | AC-UC-10-07, AC-UC-11-05, AC-UC-21-02 | EPIC-06 | US-17, US-18, US-19 | TASK-039, TASK-042, TASK-043 | TC-UC-10, TC-UC-11, TC-UC-21 |
| FR-001 | UC-01 | AC-UC-01-01–04 | EPIC-02 | US-03 | TASK-007, TASK-008 | TC-UC-01 |
| FR-002 | UC-02 | AC-UC-02-01–02 | EPIC-02 | US-04 | TASK-009, TASK-010 | TC-UC-02 |
| FR-003 | UC-03, UC-04 | AC-UC-03-01, AC-UC-04-01–03 | EPIC-04 | US-10, US-11 | TASK-026, TASK-027, TASK-028, TASK-029 | TC-UC-03, TC-UC-04 |
| FR-004 | UC-02, UC-07, UC-15 | AC-UC-02-03, AC-UC-07-06, AC-UC-15-04 | EPIC-02, EPIC-05, EPIC-08 | US-04, US-13, US-23 | TASK-015, TASK-016, TASK-031, TASK-050 | TC-UC-02, TC-UC-07, TC-UC-15 |
| FR-005 | UC-03 | AC-UC-03-01 | EPIC-04 | US-10 | TASK-026, TASK-027 | TC-UC-03 |
| FR-006 | UC-03, UC-04 | AC-UC-03-02, AC-UC-04-01–02 | EPIC-04 | US-10, US-11 | TASK-026, TASK-027, TASK-028, TASK-029 | TC-UC-03, TC-UC-04 |
| FR-007 | UC-03, UC-14 | AC-UC-03-03, AC-UC-14-04 | EPIC-04, EPIC-08 | US-10, US-22 | TASK-027, TASK-049 | TC-UC-03, TC-UC-14 |
| FR-008 | UC-03, UC-08 | AC-UC-03-04, AC-UC-08-02 | EPIC-04, EPIC-06 | US-10, US-16 | TASK-027, TASK-038, TASK-048 | TC-UC-03, TC-UC-08 |
| FR-009 | UC-05 | AC-UC-05-01–05 | EPIC-05 | US-12 | TASK-029, TASK-030 | TC-UC-05 |
| FR-010 | UC-06 | AC-UC-06-01, AC-UC-06-03 | EPIC-05 | US-14 | TASK-034, TASK-035 | TC-UC-06 |
| FR-011 | UC-06 | AC-UC-06-02 | EPIC-05 | US-14 | TASK-034, TASK-035 | TC-UC-06 |
| FR-012 | UC-07 | AC-UC-07-01–02 | EPIC-05 | US-13 | TASK-031, TASK-032 | TC-UC-07 |
| FR-013 | UC-04, UC-07, UC-11 | AC-UC-04-04, AC-UC-07-05, AC-UC-11-03 | EPIC-05 | US-13, US-15 | TASK-033, TASK-036, TASK-037 | TC-UC-04, TC-UC-07, TC-UC-11 |
| FR-014 | UC-07 | AC-UC-07-04 | EPIC-05 | US-14 | TASK-035 | TC-UC-07 |
| FR-015 | UC-08, UC-09 | AC-UC-08-01–03, AC-UC-09-01 | EPIC-06, EPIC-07 | US-16, US-20 | TASK-038, TASK-044 | TC-UC-08, TC-UC-09 |
| FR-016 | UC-08, UC-10, UC-22 | AC-UC-08-02, AC-UC-10-01, AC-UC-22-01–04 | EPIC-07 | US-21 | TASK-045, TASK-046, TASK-047 | TC-UC-08, TC-UC-10, TC-UC-22 |
| FR-017 | UC-10 | AC-UC-10-02–05 | EPIC-07 | US-21 | TASK-046, TASK-048 | TC-UC-10 |
| FR-018 | UC-10 | AC-UC-10-02, AC-UC-10-06 | EPIC-06 | US-17 | TASK-039 | TC-UC-10 |
| FR-019 | UC-12 | AC-UC-12-01–03 | EPIC-06, EPIC-08 | US-17, US-22 | TASK-040, TASK-041 | TC-UC-12 |
| FR-020 | UC-11 | AC-UC-11-01–02 | EPIC-06 | US-18 | TASK-042 | TC-UC-11 |
| FR-021 | UC-11, UC-21 | AC-UC-11-05, AC-UC-21-01–02 | EPIC-06 | US-18, US-19 | TASK-042, TASK-043 | TC-UC-11, TC-UC-21 |
| FR-022 | UC-11, UC-21 | AC-UC-11-05, AC-UC-21-02 | EPIC-06, EPIC-08 | US-18, US-19, US-24 | TASK-042, TASK-043, TASK-051 | TC-UC-11, TC-UC-21 |
| FR-023 | UC-09, UC-11, UC-21 | AC-UC-09-03, AC-UC-11-05, AC-UC-21-02 | EPIC-06, EPIC-07 | US-18, US-20, US-21 | TASK-044, TASK-042, TASK-045 | TC-UC-09, TC-UC-11, TC-UC-21 |
| FR-024 | UC-13 | AC-UC-13-01–02 | EPIC-09 | US-25 | TASK-052, TASK-053 | TC-UC-13 |
| FR-025 | UC-15 | AC-UC-15-01 | EPIC-08 | US-23 | TASK-050 | TC-UC-15 |
| FR-026 | UC-15 | AC-UC-15-02 | EPIC-08 | US-23 | TASK-050 | TC-UC-15 |
| FR-027 | UC-12, UC-14 | AC-UC-12-02, AC-UC-14-01–02 | EPIC-08 | US-22 | TASK-041, TASK-049 | TC-UC-12, TC-UC-14 |
| FR-028 | UC-16 | AC-UC-16-01–05 | EPIC-03 | US-08 | TASK-020, TASK-021 | TC-UC-16 |
| FR-029 | UC-17 | AC-UC-17-01 | EPIC-03 | US-09 | TASK-022, TASK-025 | TC-UC-17 |
| FR-030 | UC-17 | AC-UC-17-03, AC-UC-16-05 | EPIC-03 | US-09 | TASK-024, TASK-020 | TC-UC-17, TC-UC-16 |
| FR-031 | UC-18 | AC-UC-18-01–04 | EPIC-08 | US-24 | TASK-051 | TC-UC-18 |
| FR-032 | UC-19, UC-20 | AC-UC-19-01–05, AC-UC-20-01–05 | EPIC-02, EPIC-03 | US-05, US-07 | TASK-012, TASK-013, TASK-017, TASK-018, TASK-019 | TC-UC-19, TC-UC-20 |
| FR-033 | UC-21 | AC-UC-21-01–04 | EPIC-06 | US-19 | TASK-043 | TC-UC-21 |
| FR-034 | UC-02, UC-16, UC-18, UC-19, UC-20, UC-21, UC-22 | AC-UC-02-04, AC-UC-16-04, AC-UC-18-04, AC-UC-19-05, AC-UC-20-04, AC-UC-21-04, AC-UC-22-01–04 | EPIC-02, EPIC-10 | US-04, US-06, US-27 | TASK-015, TASK-016, TASK-014, TASK-055 | TC-UC-02, TC-UC-16, TC-UC-18, TC-UC-19, TC-UC-20, TC-UC-21, TC-UC-22 |
| FR-035 | UC-07, UC-18 | AC-UC-07-01, AC-UC-18-03 | EPIC-05, EPIC-08 | US-13, US-24 | TASK-031, TASK-051 | TC-UC-07, TC-UC-18 |
| FR-036 | UC-18 | AC-UC-18-03 | EPIC-08 | US-24 | TASK-051 | TC-UC-18 |
| FR-037 | UC-11, UC-18, UC-21 | AC-UC-11-05, AC-UC-18-03, AC-UC-21-02 | EPIC-06, EPIC-08 | US-18, US-19, US-24 | TASK-042, TASK-043, TASK-051 | TC-UC-11, TC-UC-18, TC-UC-21 |
| FR-038 | UC-08, UC-09 | AC-UC-08-05, AC-UC-09-04 | EPIC-07 | US-16, US-20 | TASK-038, TASK-044 | TC-UC-08, TC-UC-09 |
| FR-039 | UC-18, UC-21 | AC-UC-18-03, AC-UC-21-02 | EPIC-08, EPIC-10 | US-24, US-27 | TASK-051, TASK-055 | TC-UC-18, TC-UC-21 |
| NFR-001 | UC-07, UC-10, UC-17 | AC-UC-07-03, AC-UC-10-06, AC-UC-17-03 | EPIC-03, EPIC-05, EPIC-06 | US-09, US-13, US-17 | TASK-024, TASK-031, TASK-039, TASK-055 | TC-UC-07, TC-UC-10, TC-UC-17 |
| NFR-002 | UC-02, UC-18, UC-20, UC-21 | AC-UC-02-04, AC-UC-18-04, AC-UC-20-04, AC-UC-21-04 | EPIC-02, EPIC-08, EPIC-10 | US-04, US-06, US-24, US-27 | TASK-014, TASK-015, TASK-016, TASK-051, TASK-055 | TC-UC-02, TC-UC-18, TC-UC-20, TC-UC-21 |
| NFR-003 | UC-03, UC-14 | AC-UC-03-03, AC-UC-14-04 | EPIC-04, EPIC-08 | US-10, US-22 | TASK-027, TASK-049 | TC-UC-03, TC-UC-14 |
| NFR-004 | UC-03, UC-08, UC-10 | AC-UC-03-04, AC-UC-08-02, AC-UC-10-04–05 | EPIC-04, EPIC-06, EPIC-07 | US-10, US-16, US-21 | TASK-027, TASK-038, TASK-048 | TC-UC-03, TC-UC-08, TC-UC-10 |
| NFR-005 | UC-12, UC-14, UC-18 | AC-UC-12-01, AC-UC-14-03, AC-UC-18-03 | EPIC-06, EPIC-08 | US-17, US-22, US-24 | TASK-040, TASK-049, TASK-051 | TC-UC-12, TC-UC-14, TC-UC-18 |
| NFR-006 | UC-12, UC-13, UC-14 | AC-UC-12-02, AC-UC-13-02, AC-UC-14-01 | EPIC-08, EPIC-09 | US-22, US-25 | TASK-041, TASK-049, TASK-052, TASK-053 | TC-UC-12, TC-UC-13, TC-UC-14 |
| NFR-007 | UC-08, UC-09 | AC-UC-08-05, AC-UC-09-04 | EPIC-07 | US-16, US-20 | TASK-038, TASK-044 | TC-UC-08, TC-UC-09 |
| NFR-008 | UC-04, UC-05, UC-07 | AC-UC-04-05, AC-UC-05-03, AC-UC-07-03 | EPIC-04, EPIC-05 | US-11, US-12, US-13 | TASK-028, TASK-030, TASK-031, TASK-055 | TC-UC-04, TC-UC-05, TC-UC-07 |
| NFR-009 | UC-09, UC-10, UC-11, UC-21, UC-22 | AC-UC-09-02–03, AC-UC-10-07, AC-UC-11-05, AC-UC-21-02, AC-UC-22-02 | EPIC-06, EPIC-07 | US-18, US-19, US-20, US-21 | TASK-042, TASK-043, TASK-044, TASK-045, TASK-047 | TC-UC-09, TC-UC-10, TC-UC-11, TC-UC-21, TC-UC-22 |
| NFR-010 | UC-04, UC-07, UC-11 | AC-UC-04-04, AC-UC-07-05, AC-UC-11-03–04 | EPIC-05 | US-13, US-15 | TASK-033, TASK-036, TASK-037 | TC-UC-04, TC-UC-07, TC-UC-11 |
| CON-001 | UC-04, UC-05, UC-17 | AC-UC-04-01, AC-UC-05-01, AC-UC-17-03 | EPIC-03, EPIC-04, EPIC-05 | US-09, US-11, US-12 | TASK-024, TASK-028, TASK-030 | TC-UC-04, TC-UC-05, TC-UC-17 |
| CON-002 | UC-05 | AC-UC-05-01–04 | EPIC-05 | US-12 | TASK-030 | TC-UC-05 |
| CON-003 | UC-04, UC-07, UC-11 | AC-UC-04-04, AC-UC-07-05, AC-UC-11-03 | EPIC-05 | US-13, US-15 | TASK-033, TASK-036 | TC-UC-04, TC-UC-07, TC-UC-11 |
| CON-004 | UC-07, UC-16, UC-17 | AC-UC-07-04, AC-UC-16-01, AC-UC-17-04–05 | EPIC-03, EPIC-05 | US-08, US-09, US-14 | TASK-020, TASK-023, TASK-035 | TC-UC-07, TC-UC-16, TC-UC-17 |
| CON-005 | UC-06, UC-12, UC-14, UC-15 | AC-UC-06-01–02, AC-UC-12-02, AC-UC-14-01, AC-UC-15-02 | EPIC-05, EPIC-08 | US-14, US-22, US-23 | TASK-034, TASK-041, TASK-049, TASK-050 | TC-UC-06, TC-UC-12, TC-UC-14, TC-UC-15 |
| CON-006 | UC-03, UC-08, UC-10 | AC-UC-03-04, AC-UC-08-02, AC-UC-10-04–05 | EPIC-04, EPIC-07 | US-10, US-16, US-21 | TASK-027, TASK-038, TASK-048 | TC-UC-03, TC-UC-08, TC-UC-10 |
| CON-007 | UC-03, UC-14 | AC-UC-03-03, AC-UC-14-04 | EPIC-04, EPIC-08 | US-10, US-22 | TASK-027, TASK-049 | TC-UC-03, TC-UC-14 |
| CON-008 | UC-08, UC-09, UC-10, UC-22 | AC-UC-08-01–05, AC-UC-09-01, AC-UC-10-01–02, AC-UC-22-01–04 | EPIC-06, EPIC-07 | US-16, US-20, US-21 | TASK-038, TASK-044, TASK-045, TASK-046, TASK-047, TASK-048 | TC-UC-08, TC-UC-09, TC-UC-10, TC-UC-22 |
| CON-009 | UC-13 | AC-UC-13-01–05 | EPIC-09 | US-25, US-26 | TASK-052, TASK-053, TASK-054 | TC-UC-13 |
| CON-010 | UC-01, UC-02, UC-20 | AC-UC-01-02, AC-UC-02-04, AC-UC-20-01–05 | EPIC-02 | US-03, US-04, US-05 | TASK-007, TASK-008, TASK-012, TASK-013, TASK-015 | TC-UC-01, TC-UC-02, TC-UC-20 |
| CON-011 | UC-11, UC-16, UC-18, UC-21 | AC-UC-11-05, AC-UC-16-05, AC-UC-18-03, AC-UC-21-02 | EPIC-03, EPIC-06, EPIC-08 | US-08, US-18, US-19, US-24 | TASK-020, TASK-042, TASK-043, TASK-051 | TC-UC-11, TC-UC-16, TC-UC-18, TC-UC-21 |
| CON-012 | UC-09, UC-10, UC-11, UC-21 | AC-UC-09-02–03, AC-UC-10-07, AC-UC-11-05, AC-UC-21-02 | EPIC-06, EPIC-07 | US-18, US-19, US-20, US-21 | TASK-042, TASK-043, TASK-044, TASK-045 | TC-UC-09, TC-UC-10, TC-UC-11, TC-UC-21 |
| CON-013 | UC-03, UC-04, UC-07, UC-14, UC-15 | AC-UC-03-01, AC-UC-04-03, AC-UC-07-06, AC-UC-14-01, AC-UC-15-04 | EPIC-02, EPIC-04, EPIC-05, EPIC-08 | US-04, US-10, US-11, US-13, US-22, US-23 | TASK-015, TASK-026, TASK-028, TASK-031, TASK-049, TASK-050 | TC-UC-03, TC-UC-04, TC-UC-07, TC-UC-14, TC-UC-15 |
| EX-001 | UC-07 | AC-UC-07-02 | EPIC-05 | US-13 | TASK-031, TASK-032 | TC-UC-07 |
| EX-002 | UC-04, UC-05 | AC-UC-04-01, AC-UC-05-05 | EPIC-04, EPIC-05 | US-11, US-12 | TASK-028, TASK-030 | TC-UC-04, TC-UC-05 |
| EX-003 | UC-06 | AC-UC-06-03 | EPIC-05 | US-14 | TASK-034 | TC-UC-06 |
| EX-004 | UC-07 | AC-UC-07-03 | EPIC-05 | US-13 | TASK-031, TASK-055 | TC-UC-07 |
| EX-005 | UC-08, UC-11 | AC-UC-08-04, AC-UC-11-03 | EPIC-05, EPIC-06 | US-15, US-16 | TASK-036, TASK-038 | TC-UC-08, TC-UC-11 |
| EX-006 | UC-11 | AC-UC-11-01–02, AC-UC-11-05 | EPIC-06 | US-18 | TASK-042 | TC-UC-11 |
| EX-007 | UC-10, UC-21 | AC-UC-10-07, AC-UC-21-01 | EPIC-06 | US-17, US-19 | TASK-039, TASK-043 | TC-UC-10, TC-UC-21 |
| EX-008 | UC-02, UC-14, UC-15, UC-18, UC-19, UC-20, UC-21 | AC-UC-02-04, AC-UC-14-02, AC-UC-15-04, AC-UC-18-04, AC-UC-19-05, AC-UC-20-04, AC-UC-21-04 | EPIC-02, EPIC-08, EPIC-10 | US-04, US-06, US-24, US-27 | TASK-014, TASK-015, TASK-051, TASK-055 | TC-UC-02, TC-UC-14, TC-UC-15, TC-UC-18, TC-UC-19, TC-UC-20, TC-UC-21 |
| EX-009 | UC-16, UC-17, UC-19 | AC-UC-16-04, AC-UC-17-06, AC-UC-19-05 | EPIC-02, EPIC-03 | US-06, US-07, US-08, US-09 | TASK-014, TASK-017, TASK-020, TASK-023 | TC-UC-16, TC-UC-17, TC-UC-19 |
| EX-010 | UC-13 | AC-UC-13-04 | EPIC-09 | US-26 | TASK-054 | TC-UC-13 |
| EX-011 | UC-03 | AC-UC-03-06 | EPIC-04 | US-10 | TASK-026, TASK-027 | TC-UC-03 |
| EX-012 | UC-10, UC-22 | AC-UC-10-01, AC-UC-22-01–04 | EPIC-07 | US-21 | TASK-045, TASK-047 | TC-UC-10, TC-UC-22 |
| AMB-001 | UC-07, UC-11 | AC-UC-07-05, AC-UC-11-03 | EPIC-05 | US-13, US-15 | TASK-033, TASK-036 | TC-UC-07, TC-UC-11 |
| AMB-002 | UC-10 | AC-UC-10-01–05 | EPIC-07 | US-21 | TASK-046, TASK-048 | TC-UC-10 |
| AMB-003 | UC-13 | AC-UC-13-04 | EPIC-09 | US-26 | TASK-054 | TC-UC-13 |
| AMB-004 | UC-03 | AC-UC-03-01, AC-UC-03-05–06 | EPIC-04 | US-10 | TASK-026, TASK-027 | TC-UC-03 |
| AMB-005 | UC-04, UC-17 | AC-UC-04-01, AC-UC-17-03 | EPIC-03, EPIC-04 | US-09, US-11 | TASK-024, TASK-028 | TC-UC-04, TC-UC-17 |
| AMB-006 | UC-01 | AC-UC-01-01, AC-UC-01-04 | EPIC-02 | US-03 | TASK-007, TASK-008 | TC-UC-01 |
| AMB-007 | UC-12 | AC-UC-12-01–03 | EPIC-08 | US-17 | TASK-040 | TC-UC-12 |
| AMB-008 | UC-10, UC-22 | AC-UC-10-06, AC-UC-22-01–02 | EPIC-05, EPIC-07 | US-13, US-21 | TASK-031, TASK-047 | TC-UC-10, TC-UC-22 |
| AMB-009 | UC-20 | AC-UC-20-01–05 | EPIC-02 | US-05 | TASK-012, TASK-013 | TC-UC-20 |
| AMB-010 | N/A | N/A | EPIC-10 | US-29 | TASK-059, TASK-060 | N/A |
| AMB-011 | N/A | N/A | EPIC-10 | US-29 | TASK-059, TASK-060 | N/A |
| AMB-012 | N/A | N/A | EPIC-10 | US-29 | TASK-059, TASK-060 | N/A |
| AMB-013 | UC-11, UC-21 | AC-UC-11-05, AC-UC-21-02 | EPIC-06 | US-18, US-19 | TASK-042, TASK-043 | TC-UC-11, TC-UC-21 |

---

## 3. Missing coverage report

| Check | Result |
| --- | --- |
| Every BR requirement has a use case | Covered |
| Every PERM capability has a use case and acceptance criteria | Covered |
| Every FR requirement has a use case and acceptance criteria | Covered |
| Every NFR has measurement-linked acceptance criteria | Covered |
| Every CON constraint is represented in use cases and tests | Covered |
| Every EX scenario has a defined outcome | Covered |
| AMB-010, AMB-011, AMB-012 | Intentionally deferred; no MVP implementation task |
| AMB-013 | Not applicable because no refund exists |
| New requirements silently added during Stage 03 | None |

## 4. Coverage validation summary

1. Every approved MVP requirement has at least one relevant use case.
2. Every use case has at least three independently testable acceptance criteria.
3. Every acceptance criterion is grouped under a test case in Section 1.4.
4. Every use case that needs implementation appears in at least one user story.
5. Every user story belongs to exactly one Epic.
6. Every task has a clear outcome in Section 1.3.
7. Dependencies are respected in `05-sprint-and-milestone-plan.md`.
8. The 10-week plan stays within 10–12 hours per week with buffer.
9. Stripe is not used anywhere in the approved MVP traceability; SSLCommerz replaces it.
