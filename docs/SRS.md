Software Requirements Specification — Railway Ticket Booking System
Version: SRS v3.0
Status: Approved baseline
Source: docs/02-requirements.md v3.0; docs/03-mvp-scope.md v3.0; docs/04–08
Scope note: This SRS defines product behavior only. Technical architecture is intentionally excluded.

1. Business requirements
ID	Business requirement	Linked MVP outcome
BR-001	Enable passengers to find trains and book tickets without staff assistance.	Passenger self-service booking
BR-002	Allow one named passenger per booking, including tickets bought for another person.	Named tickets
BR-003	Protect exactly 100 seats per scheduled trip.	No overselling
BR-004	Let a passenger select numbered seats from a simple 10×10 grid.	Seat selection
BR-005	Accept online payment through SSLCommerz in BDT.	Online payment
BR-006	Confirm a booking only after validated SSLCommerz payment success and an active seat hold.	Reliable confirmation
BR-007	Send booking confirmation by email to the registered email address after confirmation.	Proof of booking
BR-008	Provide separate passenger, operator, and admin capabilities.	Role-based operation
BR-009	Let operator/admin staff create and maintain trains, schedules, trips, and fixed fares.	Train management
BR-010	Let operator/admin staff view bookings read-only; Admin also sees exceptions.	Staff visibility
BR-011	Hold selected seats for 10 minutes with lazy expiry so abandoned checkouts do not block inventory.	Temporary seat hold
BR-012	Exclude cancellation, refunds, waitlist, seat classes, quotas, staff booking writes, and capacity editing from MVP.	Simple MVP scope
BR-013	Show a clear ticket and booking history with reference, train details, named passenger, seats, total paid, and confirmation status.	Booking visibility
2. User roles and permissions
2.1 Roles
ID	Role	Description
ROLE-001	Passenger	External user who searches trains, selects seats, books tickets, pays, and views own tickets/history.
ROLE-002	Operator	Staff user who manages trains, schedules, trips, and fares and views bookings read-only.
ROLE-003	Admin	Staff user who manages users/roles and station/route data, has all Operator capabilities, and sees exceptions.
Access context: Unauthenticated visitors are treated as Guest. Guest is not a user role; it is an access state.

2.2 Permission matrix
ID	Capability	Guest	Passenger	Operator	Admin
PERM-001	Search trains	Yes	Yes	Yes	Yes
PERM-002	View seat availability	Yes	Yes	Yes	Yes
PERM-003	Register passenger account	Yes	No	No	No
PERM-004	Log in	Yes	Yes	Yes	Yes
PERM-005	Hold seats and book tickets	No	Yes	No	No
PERM-006	View own tickets and booking history	No	Yes	No	No
PERM-007	View all bookings	No	No	Yes	Yes
PERM-008	Create/update trains, schedules, trips, and fares	No	No	Yes	Yes
PERM-009	Manage stations and routes	No	No	No	Yes
PERM-010	Manage users and roles	No	No	No	Yes
PERM-011	Change train capacity	No	No	No	No
PERM-012	Manually create/amend bookings	No	No	No	No
PERM-013	Cancel or refund a ticket	No	No	No	No
PERM-014	Join a waitlist	No	No	No	No
PERM-015	Automatic refund	No	No	No	No
3. Functional requirements
3.1 Accounts and access
ID	Requirement
FR-001	The system shall allow a Guest to register a passenger account.
FR-002	The system shall allow a registered user to log in.
FR-003	The system shall allow a Guest to search trains and view seat availability without logging in.
FR-004	The system shall require an authenticated Passenger before accepting a hold, booking, checkout, ticket view, or booking-history request.
3.2 Train search and discovery
ID	Requirement
FR-005	The system shall accept search criteria consisting of origin, destination, and departure date.
FR-006	For each matching train, the system shall display train number/name, origin, destination, departure time, arrival time, fixed fare, and remaining seats for that trip.
FR-007	The system shall display all train times in Bangladesh timezone.
FR-008	The system shall display all fares in BDT.
3.3 Seat selection, named passenger, and hold
ID	Requirement
FR-009	A Passenger shall be able to select one or more available numbered seats from a 10×10 grid for the chosen trip.
FR-010	The system shall require exactly one named passenger per booking before the booking can be submitted.
FR-011	The logged-in buyer may be a different person from the named passenger.
FR-012	The system shall atomically hold all selected seats or none.
FR-013	The system shall hold selected seats for 10 minutes from server creation time and release expired holds lazily.
FR-014	The system shall create a pending booking with a snapshot of the trip fare when the hold is created.
3.4 Payment and confirmation
ID	Requirement
FR-015	The system shall route booking payment through an SSLCommerz sandbox hosted checkout in BDT.
FR-016	The system shall receive the payment notification at the backend and validate it with the SSLCommerz Order Validation API before trusting it.
FR-017	The system shall accept only validated status `VALID` or `VALIDATED` with matching transaction id, BDT amount, and currency.
FR-018	The system shall create a confirmed booking only after validated payment success and an active hold.
FR-019	The system shall assign a unique booking reference to every confirmed booking.
FR-020	If payment fails, is cancelled, or the hold expires, the system shall release the seats and issue no ticket.
FR-021	If validated payment success arrives after hold expiry, the system shall leave the booking expired, flag the exception for Admin, issue no ticket, and process no refund.
3.5 Cancellation and refund exclusion
ID	Requirement
FR-022	The system shall not provide cancellation, refund workflow, manual refund tracking, or automatic refund in MVP.
FR-023	The system shall not display a refund promise or refund notice for any payment outcome in MVP.
3.6 Email, ticket, and booking history
ID	Requirement
FR-024	After a booking is confirmed, the system shall send one confirmation email to the registered email address containing booking reference, train details, named passenger, seats, and total amount paid.
FR-025	The system shall allow a Passenger to view only their own confirmed bookings.
FR-026	Each booking history record shall show booking reference, train details, named passenger, seats, total paid, and confirmation status.
FR-027	The digital ticket shall show booking reference, train details, journey date and times, named passenger, seats, total paid, and payment status.
3.7 Staff capabilities
ID	Requirement
FR-028	An Operator or Admin shall be able to create a train with train number/name, route, and fixed fare.
FR-029	An Operator or Admin shall be able to create and update schedules and generate dated trips.
FR-030	The system shall set each generated trip to exactly 100 seats and reject any later capacity change.
FR-031	An Operator or Admin shall be able to view all bookings read-only.
FR-032	An Admin shall be able to manage stations and routes and create users and change user roles.
FR-033	An Admin shall be able to view late-payment exceptions.
FR-034	The system shall enforce PERM-001 through PERM-015 for every capability, regardless of how the capability is accessed.
3.8 Explicit MVP exclusions
ID	Requirement
FR-035	The system shall not provide seat classes, quotas, segment reuse, automatic seat assignment, or advanced coach layouts in MVP.
FR-036	The system shall not allow staff to manually create or amend bookings in MVP.
FR-037	The system shall not provide cancellation, waitlist, RAC, refund, or automatic-refund capabilities in MVP.
FR-038	The system shall not collect card details, use live payment credentials, or move real money in MVP.
FR-039	The system shall not provide real-time tracking, mobile apps, advanced analytics, or external railway integration in MVP.
4. Non-functional requirements
ID	Requirement	Measurement
NFR-001	Confirmed seats for any scheduled trip shall never exceed 100.	Concurrent successful last-seat confirmations for one trip result in at most one confirmed seat.
NFR-002	Every restricted capability shall be denied to users without the permission defined in PERM-001 through PERM-015.	Unauthorized attempts return an access-denied result and expose no restricted booking data.
NFR-003	All displayed train times shall conform to Bangladesh timezone.	Search results, ticket, confirmation email, and booking history show times aligned with Bangladesh timezone.
NFR-004	All displayed and charged monetary amounts shall be in BDT.	Search results, checkout, confirmation email, and booking history show BDT.
NFR-005	Confirmed bookings shall be immutable in MVP.	No passenger or staff flow can edit, cancel, or delete a confirmed booking.
NFR-006	Confirmation email content shall match the confirmed booking record.	Booking reference, train details, named passenger, seats, and total paid in the email match the booking record.
NFR-007	The booking flow shall not ask passengers to enter payment card details directly.	The passenger is directed to SSLCommerz for payment entry.
NFR-008	No two users shall hold or book the same seat on the same trip.	A concurrent last-seat test produces exactly one successful hold.
NFR-009	No refund capability shall exist in MVP.	No user flow, staff flow, system behavior, or message initiates or promises a refund.
NFR-010	A hold shall expire 10 minutes after server creation time.	Changing the browser clock does not extend the hold; expired seats are released on the next relevant request.
Unspecified NFRs: Performance thresholds, uptime targets, accessibility level, browser/device support, and data-retention rules are deferred to a future version under AMB-011.

5. Constraints, exceptional scenarios, and deferred items
5.1 Constraints
ID	Constraint
CON-001	Each scheduled trip has exactly 100 seats numbered 1–100, and capacity is not editable.
CON-002	Seats are selected manually; there is no automatic assignment.
CON-003	A 10-minute server-enforced hold exists; expiry is cleaned lazily without a worker.
CON-004	Fare is fixed per train and snapshotted to each trip and booking.
CON-005	One booking has exactly one named passenger; the buyer may be a different person.
CON-006	Currency is BDT.
CON-007	Timezone is Bangladesh timezone for display.
CON-008	Payment provider is SSLCommerz in sandbox mode with backend validation; no card fields are collected in the app.
CON-009	Email is the only MVP notification channel.
CON-010	Only three roles exist: Passenger, Operator, Admin.
CON-011	Cancellation, refunds, waitlist, RAC, quotas, seat classes, staff booking writes, capacity editing, and live payment credentials are out of MVP scope.
CON-012	No refund is shown, initiated, tracked, or processed anywhere in MVP.
CON-013	Search and seat viewing are public; booking actions require login.
5.2 Exceptional scenarios
ID	Scenario	Defined MVP outcome
EX-001	A passenger requests more seats than remaining seats.	The hold is rejected before payment.
EX-002	A trip has zero available seats.	No further seat can be selected for that trip.
EX-003	The named passenger field is empty.	The hold cannot be submitted.
EX-004	Two passengers attempt to hold the same seat.	Exactly one hold succeeds; the other receives a seat-unavailable result.
EX-005	A hold expires before checkout or confirmation.	Seats are released lazily; the booking is marked expired; no ticket is issued.
EX-006	Payment fails, is cancelled, or returns a non-success status.	Seats are released; no ticket is issued; no refund is shown or initiated.
EX-007	Validated payment success arrives after hold expiry.	The booking remains expired, the exception is flagged for Admin, and no ticket or refund is issued.
EX-008	A user without permission attempts a restricted capability.	Access is denied and restricted booking data is not shown.
EX-009	Staff attempt to change capacity or manually create/amend a booking.	The capability is unavailable or rejected.
EX-010	Confirmation email delivery fails.	The booking remains confirmed; the email failure is recorded and logged.
EX-011	A search returns no trains.	An empty-results message is shown.
EX-012	Duplicate payment notifications occur.	Notifications are deduplicated by validation id; no duplicate ticket or email is created.
5.3 Deferred and resolved items
ID	Item	Status
AMB-001	Hold expiry behavior	Resolved in MVP: 10-minute hold with lazy cleanup.
AMB-002	SSLCommerz status-to-outcome mapping	Resolved in MVP: validated `VALID`/`VALIDATED` confirms; other outcomes release seats with no ticket and no refund.
AMB-003	Email delivery failure behavior	Resolved in MVP: booking stays confirmed; email failure is recorded and logged.
AMB-004	Zero-result search, invalid dates, identical origin/destination, date range	Resolved in MVP with defined validation and empty-result behavior.
AMB-005	Remaining-seat calculation	Resolved for MVP: 100 minus held minus booked seats for the specific trip.
AMB-006	Registration field validation	Resolved through Better Auth-managed validation.
AMB-007	Booking reference format	Resolved as a unique uppercase reference generated on confirmation.
AMB-008	Duplicate submission behavior	Resolved with atomic seat updates and validation-id deduplication.
AMB-009	Initial Admin provisioning	Resolved: seeded out of band before launch.
AMB-010	Support path for issues	Deferred to future version.
AMB-011	Performance, uptime, accessibility, browser/device, retention, audit UI	Deferred to future version.
AMB-012	Formatting rules for names, train fields, and money	Deferred to future version.
AMB-013	Internal refund tracking	Not applicable: no refund capability exists in MVP.
6. User stories and acceptance criteria
US-001 — Search trains
AC ID	Acceptance criterion	Linked requirements
AC-US-001-01	Given valid origin, destination, and departure date, the system displays matching trains.	FR-003, FR-005
AC-US-001-02	Each displayed train includes required train fields, fixed fare, and remaining seats.	FR-006
AC-US-001-03	Displayed train times are in Bangladesh timezone.	FR-007
AC-US-001-04	Displayed fares are in BDT.	FR-008
US-002 — Register and log in
AC ID	Acceptance criterion	Linked requirements
AC-US-002-01	A Guest can register a passenger account.	FR-001
AC-US-002-02	A registered user can log in.	FR-002
AC-US-002-03	An unauthenticated user cannot hold, book, or view booking history.	FR-004
US-003 — Select seats and create a hold
AC ID	Acceptance criterion	Linked requirements
AC-US-003-01	The passenger can select one or more available numbered seats.	FR-009
AC-US-003-02	The system requires exactly one named passenger per booking.	FR-010, FR-011
AC-US-003-03	All selected seats are held or none are held.	FR-012, NFR-008
AC-US-003-04	The hold lasts 10 minutes from server time and releases lazily on expiry.	FR-013, NFR-010
AC-US-003-05	No booking can cause confirmed seats for a trip to exceed 100.	FR-014, NFR-001
US-004 — Pay and confirm
AC ID	Acceptance criterion	Linked requirements
AC-US-004-01	Payment is performed through SSLCommerz sandbox in BDT.	FR-015
AC-US-004-02	Payment success is trusted only after backend notification validation.	FR-016, FR-017
AC-US-004-03	If validation succeeds and the hold is active, the booking is confirmed and a booking reference is assigned.	FR-018, FR-019
AC-US-004-04	If validation fails or the hold expired, no ticket is issued.	FR-020, FR-021
AC-US-004-05	No refund is shown, initiated, or processed for any outcome.	FR-022, FR-023, NFR-009
US-005 — Receive confirmation email
AC ID	Acceptance criterion	Linked requirements
AC-US-005-01	A confirmation email is sent after the booking is confirmed.	FR-024
AC-US-005-02	The email is sent to the registered email address.	FR-024
AC-US-005-03	The email contains booking reference, train details, named passenger, seats, and total paid.	FR-024, NFR-006
US-006 — View ticket and own booking history
AC ID	Acceptance criterion	Linked requirements
AC-US-006-01	A Passenger sees only their own confirmed bookings.	FR-025
AC-US-006-02	Each record shows booking reference, train details, named passenger, seats, total paid, and confirmation status.	FR-026
AC-US-006-03	The ticket shows the same confirmed booking fields.	FR-027
US-007 — Manage trains and trips
AC ID	Acceptance criterion	Linked requirements
AC-US-007-01	Operator/Admin can create a train with required fields and fixed fare.	FR-028
AC-US-007-02	Operator/Admin can manage schedules and generate dated trips.	FR-029
AC-US-007-03	Each generated trip has exactly 100 seats and capacity cannot be changed.	FR-030, CON-001
US-008 — View all bookings
AC ID	Acceptance criterion	Linked requirements
AC-US-008-01	Operator/Admin can view all bookings read-only.	FR-031
AC-US-008-02	Passenger cannot view all bookings.	FR-034
US-009 — Manage catalogue, users, and roles
AC ID	Acceptance criterion	Linked requirements
AC-US-009-01	Admin can manage stations and routes.	FR-032
AC-US-009-02	Admin can create users and change roles among Passenger, Operator, and Admin.	FR-032
AC-US-009-03	Admin can view late-payment exceptions.	FR-033
AC-US-009-04	Operator cannot manage users, roles, stations, or routes.	FR-034
US-010 — Enforce MVP boundaries
AC ID	Acceptance criterion	Linked requirements
AC-US-010-01	No cancellation, waitlist, RAC, quota, class, or refund capability is available.	FR-035, FR-037
AC-US-010-02	No staff user can manually create or amend a booking.	FR-036
AC-US-010-03	No card fields, live credentials, or real money are used.	FR-038
AC-US-010-04	No tracking, mobile app, analytics, or external integration is present.	FR-039
7. MVP and future scope
7.1 MVP scope
The MVP includes requirements supporting:

Passenger registration/login
Public train search
Public seat availability
Numbered seat selection with one named passenger per booking
10-minute seat hold with lazy expiry
100 seats per scheduled trip
Fixed fare per train with trip snapshot
SSLCommerz sandbox payment in BDT
Backend-validated payment confirmation with deduplication
Confirmed bookings with booking references
Digital ticket
Confirmation email with seats
Passenger booking history
Operator/admin train, schedule, trip, and fare management
Admin station/route and user/role management
Operator/admin read-only booking visibility
Admin late-payment exception visibility
No refund anywhere in MVP
7.2 Future scope
Deferred or explicitly out of MVP:

Cancellation
Refund workflow
Automatic refund
In-app refund tracking
Waitlist and RAC
Quotas
Seat classes
Segment-based seat reuse
Multiple named passengers per booking
Staff-assisted booking creation or amendment
Capacity editing
Dynamic pricing
Coupons and discounts
PDF ticket download
QR ticket verification
Availability caching
Rate limiting
Audit-log screen
SMS or push notifications
External timetable integrations
Advanced reporting/analytics
Multi-leg or connecting journeys
Live SSLCommerz credentials
Dedicated support UI
Legal/tax documents such as invoices or receipts
8. Requirement status note
All deferred items have been explicitly accepted as future-version work. No MVP behavior has been invented for them. No refund behavior is included in MVP.
