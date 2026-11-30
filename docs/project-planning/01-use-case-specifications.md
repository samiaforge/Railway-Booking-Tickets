# Stage 03 — Use Case Specifications

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Proposed for approval |
| Source | `SRS.md` v3.0; `docs/02-requirements.md` v3.0; `docs/03-mvp-scope.md` v3.0 |
| Scope | Approved MVP only. No application implementation is included in this stage. |

**Important correction:** The Stage 03 brief listed “Stripe Checkout in Test Mode” and “Stripe webhook handling.” The approved baseline is **SSLCommerz sandbox hosted checkout** with backend IPN validation. Stripe is a removed scope item and is not used in these use cases.

---

## 1. Use case inventory

### 1.1 Passenger / Guest use cases

| ID | Use case name | Primary actor |
| --- | --- | --- |
| UC-01 | Register passenger account | Guest |
| UC-02 | Log in and access protected features | Passenger / Operator / Admin |
| UC-03 | Search scheduled trains | Guest |
| UC-04 | View journey-specific seat availability | Guest |
| UC-05 | Select multiple available seats | Passenger |
| UC-06 | Enter named passenger details | Passenger |
| UC-07 | Hold selected seats and create pending booking | Passenger |
| UC-08 | Initiate SSLCommerz checkout | Passenger |
| UC-09 | Pay on the SSLCommerz hosted page | Passenger |
| UC-14 | View digital ticket | Passenger |
| UC-15 | View own booking history | Passenger |

### 1.2 Operator use cases

| ID | Use case name | Primary actor |
| --- | --- | --- |
| UC-16 | Create train with fixed fare | Operator |
| UC-17 | Manage schedules and generate trips | Operator |
| UC-18 | View all bookings read-only | Operator |

### 1.3 Admin use cases

| ID | Use case name | Primary actor |
| --- | --- | --- |
| UC-19 | Manage stations and routes | Admin |
| UC-20 | Manage users and roles | Admin |
| UC-21 | View exceptions | Admin |
| UC-16 | Create train with fixed fare | Admin |
| UC-17 | Manage schedules and generate trips | Admin |
| UC-18 | View all bookings read-only | Admin |

### 1.4 System use cases

| ID | Use case name | Primary actor |
| --- | --- | --- |
| UC-10 | Verify payment notification and confirm booking | System |
| UC-11 | Release seats after failure, cancel, or hold expiry | System |
| UC-12 | Generate digital ticket and booking reference | System |
| UC-13 | Send booking confirmation email | System |
| UC-22 | Deduplicate repeated payment notifications | System |

---

## 2. Detailed use case specifications

## UC-01 — Register passenger account

- **Primary actor:** Guest
- **Supporting actors:** Better Auth, MongoDB
- **Description and purpose:** A visitor creates a Passenger account so they can hold seats, book, pay, and view their own bookings.
- **Preconditions:** The visitor is not logged in. The email is not already registered.
- **Trigger:** The visitor submits the registration form.
- **Main success scenario:**
  1. Guest enters name, email, and password.
  2. System validates the fields.
  3. System creates the account with role `passenger`.
  4. System confirms registration and allows login.
- **Alternative flows:** If the visitor is already logged in, the system redirects to search.
- **Exception and failure scenarios:** Duplicate email or invalid fields are rejected. A submitted `role` value is ignored.
- **Postconditions:** A Passenger account exists. No Operator/Admin account can be created this way.
- **Related business rules:** BR-008, BR-011, CON-010, CON-013
- **Related requirements:** FR-001, FR-004, PERM-003, NFR-002

## UC-02 — Log in and access protected features

- **Primary actor:** Passenger / Operator / Admin
- **Supporting actors:** Better Auth, JWT plugin
- **Description and purpose:** A registered user logs in and gains access only to features allowed for their role.
- **Preconditions:** The user has an account.
- **Trigger:** The user submits valid login credentials.
- **Main success scenario:**
  1. User enters email and password.
  2. System verifies credentials.
  3. System creates the normal session and issues a JWT for protected API calls.
  4. System displays navigation for the user's role.
- **Alternative flows:** A logged-in user choosing logout ends the session.
- **Exception and failure scenarios:** Invalid credentials are rejected. Expired or altered JWT is denied. Insufficient role returns access denied.
- **Postconditions:** The user has a valid session and role-scoped access.
- **Related business rules:** BR-008, CON-010
- **Related requirements:** FR-002, FR-004, FR-034, PERM-001–PERM-015, NFR-002

## UC-03 — Search scheduled trains

- **Primary actor:** Guest
- **Supporting actors:** Trip catalogue
- **Description and purpose:** Anyone can find trains for an origin, destination, and journey date without logging in.
- **Preconditions:** The station catalogue contains valid stations and generated trips exist.
- **Trigger:** The user submits origin, destination, and date.
- **Main success scenario:**
  1. User selects origin and destination and picks a date.
  2. System validates the criteria.
  3. System returns matching trips where origin comes before destination on the route.
  4. Each result shows train number/name, origin, destination, departure, arrival, fixed fare, and remaining seats.
- **Alternative flows:** No matching trips produces an empty-results message.
- **Exception and failure scenarios:** Same origin/destination, unknown station, or invalid date is rejected.
- **Postconditions:** No state changes. Results are read-only.
- **Related business rules:** BR-001, BR-011, CON-006, CON-007, CON-013
- **Related requirements:** FR-003, FR-005–FR-008, PERM-001, EX-011, AMB-004

## UC-04 — View journey-specific seat availability

- **Primary actor:** Guest
- **Supporting actors:** Seat inventory
- **Description and purpose:** Anyone can see the 100 numbered seats for one scheduled trip and their current states.
- **Preconditions:** The trip exists and has 100 seats.
- **Trigger:** The user opens a trip's seat view.
- **Main success scenario:**
  1. System runs lazy expiry for expired holds.
  2. System returns exactly 100 seats numbered 1–100.
  3. System displays each seat as available, held, or booked.
- **Alternative flows:** A public visitor sees the grid but cannot select seats.
- **Exception and failure scenarios:** Unknown trip returns not found.
- **Postconditions:** No state changes except lazy expiry of already-expired holds.
- **Related business rules:** BR-003, BR-004, CON-001, CON-003, CON-013
- **Related requirements:** FR-003, FR-006, FR-013, PERM-002, NFR-008, NFR-010

## UC-05 — Select multiple available seats

- **Primary actor:** Passenger
- **Supporting actors:** Seat inventory UI
- **Description and purpose:** A logged-in Passenger chooses one or more available numbered seats on the 10×10 grid.
- **Preconditions:** The user is logged in as Passenger. The trip has available seats.
- **Trigger:** The passenger clicks available seat buttons and continues.
- **Main success scenario:**
  1. System shows the 100-seat grid.
  2. Passenger selects one or more available seats.
  3. System prevents selection of held or booked seats.
  4. System shows selected count and total fare.
- **Alternative flows:** Passenger deselects a seat before continuing.
- **Exception and failure scenarios:** All seats unavailable prevents selection. A stale page is refreshed with current states.
- **Postconditions:** No reservation yet; selection is only local UI state.
- **Related business rules:** BR-001, BR-003, BR-004, CON-001, CON-002
- **Related requirements:** FR-009, FR-010, PERM-005, NFR-008, EX-002

## UC-06 — Enter named passenger details

- **Primary actor:** Passenger
- **Supporting actors:** Booking form
- **Description and purpose:** The buyer identifies the person travelling. The buyer may be someone else.
- **Preconditions:** Seats are selected and the user is logged in.
- **Trigger:** The passenger submits the booking details form.
- **Main success scenario:**
  1. Passenger enters one required passenger name.
  2. Passenger enters contact email and phone.
  3. Passenger may enter optional ID last four digits.
  4. System validates the fields.
- **Alternative flows:** Contact email is prefilled from the account and can be edited.
- **Exception and failure scenarios:** Empty passenger name prevents submission. Full ID number, age, gender, or card fields are not accepted.
- **Postconditions:** Valid passenger details are attached to the pending hold request.
- **Related business rules:** BR-002, BR-005, CON-005
- **Related requirements:** FR-010, FR-011, EX-003, NFR-008

## UC-07 — Hold selected seats and create pending booking

- **Primary actor:** Passenger
- **Supporting actors:** System, seat inventory
- **Description and purpose:** The backend reserves all selected seats for 10 minutes and creates a pending booking.
- **Preconditions:** Valid seat selection and named passenger details exist. User is authenticated as Passenger.
- **Trigger:** The passenger submits the hold request.
- **Main success scenario:**
  1. System runs lazy expiry.
  2. System sorts seats ascending.
  3. System atomically changes every requested seat from available to held.
  4. System creates a hold with a 10-minute expiry.
  5. System creates a pending booking with fare snapshot and named passenger.
  6. System returns booking id, hold id, seats, fare, and expiry time.
- **Alternative flows:** None for a successful hold.
- **Exception and failure scenarios:** If any seat is unavailable, the system releases any seats it already held for this attempt and returns a conflict.
- **Postconditions:** Seats are held. Booking status is pending. No payment has started.
- **Related business rules:** BR-001, BR-003, BR-011, CON-002, CON-003, CON-004
- **Related requirements:** FR-012–FR-014, NFR-001, NFR-008, NFR-010, EX-001, EX-004

## UC-08 — Initiate SSLCommerz checkout

- **Primary actor:** Passenger
- **Supporting actors:** SSLCommerz sandbox, System
- **Description and purpose:** The backend creates a hosted payment session using the booking fare snapshot.
- **Preconditions:** An active hold and pending booking exist. The hold has not expired.
- **Trigger:** The passenger clicks “Pay with SSLCommerz.”
- **Main success scenario:**
  1. System verifies ownership and hold activity.
  2. System sends BDT amount, transaction id, return URLs, and IPN URL to SSLCommerz sandbox.
  3. SSLCommerz returns a `GatewayPageURL`.
  4. System stores the session key and returns the gateway URL.
- **Alternative flows:** Passenger can cancel before redirecting; the hold remains until expiry.
- **Exception and failure scenarios:** Expired hold or gateway error prevents session creation.
- **Postconditions:** A payment session exists; booking remains pending.
- **Related business rules:** BR-005, BR-006, BR-011, CON-008
- **Related requirements:** FR-015, FR-016, NFR-004, NFR-007, EX-005

## UC-09 — Pay on the SSLCommerz hosted page

- **Primary actor:** Passenger
- **Supporting actors:** SSLCommerz sandbox
- **Description and purpose:** The passenger completes payment on the gateway-hosted page. The app never collects card details.
- **Preconditions:** A valid gateway URL exists.
- **Trigger:** Browser redirects to `GatewayPageURL`.
- **Main success scenario:**
  1. Passenger enters sandbox test card details on SSLCommerz.
  2. SSLCommerz processes the test payment.
  3. SSLCommerz sends an IPN to the backend.
  4. SSLCommerz redirects the browser to a return URL for display.
- **Alternative flows:** Passenger cancels or the payment fails on the gateway.
- **Exception and failure scenarios:** Uncertain or delayed status is handled by the backend validation workflow.
- **Postconditions:** Payment outcome exists at SSLCommerz; application state changes only after backend validation.
- **Related business rules:** BR-005, BR-006, CON-008, CON-012
- **Related requirements:** FR-015, FR-016, NFR-007, NFR-009

## UC-10 — Verify payment notification and confirm booking

- **Primary actor:** System
- **Supporting actors:** SSLCommerz Order Validation API, booking records
- **Description and purpose:** The backend validates IPN data before confirming a booking.
- **Preconditions:** IPN received with transaction id and validation id.
- **Trigger:** SSLCommerz POSTs to `/api/payments/ipn`.
- **Main success scenario:**
  1. System requires transaction id, validation id, and status.
  2. System calls the Order Validation API with validation id and store credentials.
  3. System accepts only `VALID` or `VALIDATED`.
  4. System verifies matching transaction id, BDT amount, and currency.
  5. System runs lazy expiry.
  6. If the hold is active, system marks seats booked, assigns a booking reference, and confirms the booking.
  7. System records the validated notification.
- **Alternative flows:** Duplicate notification is handled by UC-22.
- **Exception and failure scenarios:** Validation failure, amount mismatch, wrong currency, provider error, or expired hold prevents confirmation.
- **Postconditions:** Confirmed booking with reference, or no confirmation with logged reason.
- **Related business rules:** BR-006, BR-007, BR-011, CON-004, CON-008
- **Related requirements:** FR-016–FR-019, FR-034, NFR-001, NFR-009, EX-007, EX-012

## UC-11 — Release seats after failure, cancel, or hold expiry

- **Primary actor:** System
- **Supporting actors:** Seat inventory, bookings
- **Description and purpose:** Seats are released when payment does not confirm or a hold expires.
- **Preconditions:** Seats are held by a specific hold id.
- **Trigger:** Payment failure/cancel notification, or an expired hold is encountered during lazy cleanup.
- **Main success scenario:**
  1. System identifies the hold and matching seats.
  2. System changes seats to available only when the hold id matches.
  3. System marks the booking failed, cancelled, or expired.
  4. System issues no ticket and sends no email.
- **Alternative flows:** A stale cleanup attempt finds a newer hold and does nothing.
- **Exception and failure scenarios:** Database failure is logged and retried on a later request.
- **Postconditions:** Seats are available again. No confirmed booking exists.
- **Related business rules:** BR-003, BR-011, CON-003, CON-012
- **Related requirements:** FR-013, FR-020, FR-021, NFR-009, NFR-010, EX-005, EX-006

## UC-12 — Generate digital ticket and booking reference

- **Primary actor:** System
- **Supporting actors:** Booking record
- **Description and purpose:** A confirmed booking gets a unique reference and a digital ticket view.
- **Preconditions:** Booking is confirmed by validated payment.
- **Trigger:** Confirmation completes in UC-10.
- **Main success scenario:**
  1. System generates one unique uppercase booking reference.
  2. System stores the reference on the booking.
  3. System makes the ticket show train details, named passenger, seats, total paid, and statuses.
- **Alternative flows:** None.
- **Exception and failure scenarios:** Duplicate reference is rejected and regenerated.
- **Postconditions:** Ticket is viewable and reference is stable.
- **Related business rules:** BR-007, BR-011, CON-005
- **Related requirements:** FR-019, FR-027, NFR-005, NFR-006

## UC-13 — Send booking confirmation email

- **Primary actor:** System
- **Supporting actors:** SMTP provider
- **Description and purpose:** The registered buyer receives proof of booking after confirmation.
- **Preconditions:** Booking is confirmed. SMTP settings exist.
- **Trigger:** Confirmation completes in UC-10.
- **Main success scenario:**
  1. System builds an email with reference, train details, named passenger, seats, and total paid.
  2. System sends it to the registered email address.
  3. System records email status as sent.
- **Alternative flows:** None in the happy path.
- **Exception and failure scenarios:** SMTP failure is logged and status becomes failed; booking stays confirmed.
- **Postconditions:** One email attempt is recorded.
- **Related business rules:** BR-007, BR-011, CON-009
- **Related requirements:** FR-024, NFR-006, EX-010, AMB-003

## UC-14 — View digital ticket

- **Primary actor:** Passenger
- **Supporting actors:** Ticket view
- **Description and purpose:** A Passenger opens their confirmed ticket.
- **Preconditions:** Passenger is logged in and owns the booking.
- **Trigger:** Passenger opens a ticket link from history or confirmation page.
- **Main success scenario:**
  1. System verifies ownership.
  2. System displays reference, train details, journey date and times, named passenger, seats, total paid, and payment status.
- **Alternative flows:** Operator/Admin can open any ticket read-only through staff views.
- **Exception and failure scenarios:** Another Passenger's reference returns not found.
- **Postconditions:** No state changes.
- **Related business rules:** BR-007, CON-005, CON-013
- **Related requirements:** FR-027, FR-034, NFR-005, NFR-006, EX-008

## UC-15 — View own booking history

- **Primary actor:** Passenger
- **Supporting actors:** Booking records
- **Description and purpose:** A Passenger reviews their own confirmed bookings.
- **Preconditions:** Passenger is logged in.
- **Trigger:** Passenger opens “My Bookings.”
- **Main success scenario:**
  1. System filters bookings by the logged-in buyer id.
  2. System lists newest first with reference, train details, named passenger, seats, total paid, and confirmation status.
- **Alternative flows:** Empty history shows a friendly empty state.
- **Exception and failure scenarios:** Unauthenticated access is denied.
- **Postconditions:** No state changes.
- **Related business rules:** BR-007, CON-005, CON-013
- **Related requirements:** FR-025, FR-026, PERM-006, EX-008

## UC-16 — Create train with fixed fare

- **Primary actor:** Operator / Admin
- **Supporting actors:** Route catalogue
- **Description and purpose:** Staff create a train with a fixed fare for future trips.
- **Preconditions:** Actor is Operator or Admin. At least one valid route exists.
- **Trigger:** Staff submits the train form.
- **Main success scenario:**
  1. Staff enters train number, name, route, and fixed fare.
  2. System validates uniqueness and route existence.
  3. System creates the train with `fareBdt`.
- **Alternative flows:** Admin may also create the route first through UC-19.
- **Exception and failure scenarios:** Duplicate number, invalid fare, or unknown route is rejected.
- **Postconditions:** Train exists with fixed fare. Capacity is not part of the train form.
- **Related business rules:** BR-009, BR-011, CON-004, CON-011
- **Related requirements:** FR-028, FR-034, PERM-008, EX-009

## UC-17 — Manage schedules and generate trips

- **Primary actor:** Operator / Admin
- **Supporting actors:** Train catalogue
- **Description and purpose:** Staff define weekday schedules and generate dated trips with exactly 100 seats.
- **Preconditions:** Train exists. Actor is Operator or Admin.
- **Trigger:** Staff creates a schedule or generates trips for a date range.
- **Main success scenario:**
  1. Staff enters departure/arrival times and weekday rules.
  2. Staff chooses a date range.
  3. System creates trips only for matching dates.
  4. System snapshots the train fare and creates seats 1–100 for each trip.
- **Alternative flows:** Editing a fare affects only future generated trips.
- **Exception and failure scenarios:** Invalid dates or interrupted seat generation prevents publishing the trip.
- **Postconditions:** Trips exist with fare snapshots and 100 seats each.
- **Related business rules:** BR-003, BR-009, CON-001, CON-004
- **Related requirements:** FR-029, FR-030, NFR-001, EX-009

## UC-18 — View all bookings read-only

- **Primary actor:** Operator / Admin
- **Supporting actors:** Booking records
- **Description and purpose:** Staff review bookings without changing them.
- **Preconditions:** Actor is Operator or Admin.
- **Trigger:** Staff opens the staff bookings page.
- **Main success scenario:**
  1. System lists all bookings with optional trip filter.
  2. System shows reference or pending state, train, named passenger, seats, statuses, and total paid.
  3. System hides all write controls.
- **Alternative flows:** Admin can also open exceptions through UC-21.
- **Exception and failure scenarios:** Passenger or Guest access is denied.
- **Postconditions:** No state changes.
- **Related business rules:** BR-010, BR-011, CON-010, CON-011
- **Related requirements:** FR-031, FR-034, PERM-007, PERM-010, PERM-012, NFR-002, EX-008

## UC-19 — Manage stations and routes

- **Primary actor:** Admin
- **Supporting actors:** Station and route catalogues
- **Description and purpose:** Admin builds the ordered station list that trains and search depend on.
- **Preconditions:** Actor is Admin.
- **Trigger:** Admin creates or edits a station or route.
- **Main success scenario:**
  1. Admin enters station code, name, and city.
  2. Admin creates a route with at least two ordered distinct stations.
  3. System validates uniqueness and ordering.
- **Alternative flows:** Admin edits an existing station or route.
- **Exception and failure scenarios:** Duplicate code/name, repeated stop, or too few stops is rejected.
- **Postconditions:** Catalogue is updated for future trains and search.
- **Related business rules:** BR-009, CON-010
- **Related requirements:** FR-032, FR-034, PERM-009, EX-009

## UC-20 — Manage users and roles

- **Primary actor:** Admin
- **Supporting actors:** Better Auth admin plugin
- **Description and purpose:** Admin creates staff users and changes roles among Passenger, Operator, and Admin.
- **Preconditions:** Actor is Admin.
- **Trigger:** Admin opens user management and changes a role or creates a user.
- **Main success scenario:**
  1. Admin lists users.
  2. Admin chooses a valid role.
  3. System updates the role through the admin plugin.
- **Alternative flows:** Admin revokes staff access by setting role back to `passenger`.
- **Exception and failure scenarios:** Operator or Passenger attempts are denied. Invalid roles are rejected.
- **Postconditions:** User role is updated; next JWT reflects the new role.
- **Related business rules:** BR-008, BR-011, CON-010
- **Related requirements:** FR-032, FR-034, PERM-010, NFR-002, EX-008

## UC-21 — View exceptions

- **Primary actor:** Admin
- **Supporting actors:** Booking exception flags
- **Description and purpose:** Admin sees validated payments that could not be fulfilled because the hold expired.
- **Preconditions:** Actor is Admin. An exception flag exists.
- **Trigger:** Admin opens the exceptions page.
- **Main success scenario:**
  1. System lists flagged bookings.
  2. System shows reason, statuses, and timestamp.
  3. System provides no refund or edit action.
- **Alternative flows:** Empty list shows a friendly empty state.
- **Exception and failure scenarios:** Operator or Passenger access is denied.
- **Postconditions:** No state changes. No refund is initiated.
- **Related business rules:** BR-010, BR-011, CON-012
- **Related requirements:** FR-033, FR-034, NFR-009, CON-012, EX-007

## UC-22 — Deduplicate repeated payment notifications

- **Primary actor:** System
- **Supporting actors:** Payment notification log
- **Description and purpose:** Replayed IPN notifications must not create duplicate tickets or emails.
- **Preconditions:** A validated notification id already exists.
- **Trigger:** SSLCommerz sends the same validation id again.
- **Main success scenario:**
  1. System checks the validation id before processing.
  2. System returns success without repeating confirmation or email.
  3. System logs the duplicate.
- **Alternative flows:** A new validation id follows the normal UC-10 flow.
- **Exception and failure scenarios:** Missing validation id returns validation error.
- **Postconditions:** One confirmation, one ticket, and one email attempt per booking.
- **Related business rules:** BR-006, BR-011, CON-008
- **Related requirements:** FR-016, FR-017, FR-034, NFR-006, NFR-009, EX-012
