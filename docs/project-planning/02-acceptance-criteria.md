# Stage 03 — Use Case Acceptance Criteria

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Proposed for approval |
| Source | `docs/project-planning/01-use-case-specifications.md`; `SRS.md` v3.0 |
| Format | Given-When-Then (Gherkin-style) |

These criteria are independently testable. Technical implementation is not assumed. Stripe is excluded; all payment criteria use SSLCommerz sandbox.

---

## UC-01 — Register passenger account

- **AC-UC-01-01:** Given a Guest is on the registration page, when they submit a unique email, name, and valid password, then a Passenger account is created.
- **AC-UC-01-02:** Given a registration form includes `role: admin` or `role: operator`, when the account is created, then the role is still `passenger`.
- **AC-UC-01-03:** Given an email is already registered, when registration is submitted, then the system rejects it and does not create a second account.
- **AC-UC-01-04:** Given required fields are empty or invalid, when registration is submitted, then the system shows validation errors and creates no account.

## UC-02 — Log in and access protected features

- **AC-UC-02-01:** Given a registered user, when they submit correct credentials, then login succeeds and role-appropriate navigation is shown.
- **AC-UC-02-02:** Given incorrect credentials, when login is submitted, then access is denied and no protected data is shown.
- **AC-UC-02-03:** Given a protected booking action, when an unauthenticated user attempts it, then access is denied.
- **AC-UC-02-04:** Given a Passenger attempts an Operator or Admin capability, when the request is made, then access is denied and no restricted data is exposed.
- **AC-UC-02-05:** Given an expired or altered JWT, when a protected request is made, then access is denied.

## UC-03 — Search scheduled trains

- **AC-UC-03-01:** Given a Guest is on the search page, when they submit valid origin, destination, and departure date, then matching scheduled trips are displayed.
- **AC-UC-03-02:** Given matching trips are displayed, when the results are viewed, then each result shows train number/name, origin, destination, departure time, arrival time, fare, and remaining seats.
- **AC-UC-03-03:** Given displayed times, when results are viewed, then all times are in Bangladesh timezone.
- **AC-UC-03-04:** Given displayed fares, when results are viewed, then all amounts are in BDT.
- **AC-UC-03-05:** Given origin equals destination, when search is submitted, then the system rejects the search.
- **AC-UC-03-06:** Given no trips match the date, when search is submitted, then an empty-results message is shown.

## UC-04 — View journey-specific seat availability

- **AC-UC-04-01:** Given a scheduled trip exists, when a Guest opens its seat view, then exactly 100 seats numbered 1–100 are displayed.
- **AC-UC-04-02:** Given seats are available, held, or booked, when the grid is displayed, then each state is shown by text and colour.
- **AC-UC-04-03:** Given a Guest views the grid, when they attempt to select a seat, then selection is not allowed.
- **AC-UC-04-04:** Given a hold has expired, when availability is requested, then its seats are shown as available before the count is calculated.
- **AC-UC-04-05:** Given two trips of the same train on different dates, when both seat views are opened, then availability is independent for each trip.

## UC-05 — Select multiple available seats

- **AC-UC-05-01:** Given a logged-in Passenger views available seats, when they click an available seat, then that seat becomes selected.
- **AC-UC-05-02:** Given a seat is selected, when the Passenger clicks it again, then it is deselected.
- **AC-UC-05-03:** Given a held or booked seat, when the Passenger attempts to select it, then the selection is prevented.
- **AC-UC-05-04:** Given multiple seats are selected, when the selection is reviewed, then the count and total fare match the selected seats and fixed trip fare.
- **AC-UC-05-05:** Given no seat is selected, when the Passenger continues, then the system prevents submission.

## UC-06 — Enter named passenger details

- **AC-UC-06-01:** Given seats are selected, when the Passenger opens the details form, then exactly one required passenger name field is shown.
- **AC-UC-06-02:** Given the buyer and traveller are different people, when the form is submitted, then the booking stores the entered passenger name separately from the buyer account.
- **AC-UC-06-03:** Given the passenger name is empty, when the form is submitted, then the system rejects the submission.
- **AC-UC-06-04:** Given the form is displayed, when it is reviewed, then no card field, full ID number, age, or gender field is present.

## UC-07 — Hold selected seats and create pending booking

- **AC-UC-07-01:** Given a Passenger submits three available seats, when the hold request is processed, then all three seats become held.
- **AC-UC-07-02:** Given only two of three requested seats are available, when the hold request is processed, then no seat is held and a partial-seat conflict is returned.
- **AC-UC-07-03:** Given two Passengers request the same last seat concurrently, when both requests are processed, then exactly one hold succeeds.
- **AC-UC-07-04:** Given a hold is created, when the booking record is inspected, then its status is pending and it contains the named passenger, seats, and fare snapshot.
- **AC-UC-07-05:** Given a hold is created, when its expiry time is checked, then it is exactly 10 minutes after server creation time.
- **AC-UC-07-06:** Given an unauthenticated user submits a hold request, when the request is processed, then access is denied and no seat changes.

## UC-08 — Initiate SSLCommerz checkout

- **AC-UC-08-01:** Given an active hold owned by the Passenger, when checkout is requested, then the backend creates an SSLCommerz sandbox session.
- **AC-UC-08-02:** Given a checkout session is created, when the request to SSLCommerz is inspected, then currency is BDT and amount equals the booking fare snapshot.
- **AC-UC-08-03:** Given the gateway returns a hosted URL, when the response is shown, then the Passenger is redirected to the SSLCommerz-hosted page.
- **AC-UC-08-04:** Given the hold has expired, when checkout is requested, then no session is created and the user is asked to select seats again.
- **AC-UC-08-05:** Given the app UI is inspected, when payment fields are reviewed, then no card number, CVV, or expiry field is present.

## UC-09 — Pay on the SSLCommerz hosted page

- **AC-UC-09-01:** Given a valid gateway URL, when the Passenger completes the sandbox payment, then SSLCommerz sends a payment notification to the backend.
- **AC-UC-09-02:** Given the Passenger cancels on the gateway, when the cancel return is opened, then no ticket is issued by the return URL.
- **AC-UC-09-03:** Given a browser manually opens a success return URL, when the page loads, then it displays backend-authoritative status and does not confirm payment.
- **AC-UC-09-04:** Given the app stores payment data, when the database is inspected, then no card details are present.

## UC-10 — Verify payment notification and confirm booking

- **AC-UC-10-01:** Given an IPN has valid transaction id and validation id, when the backend receives it, then the Order Validation API is called.
- **AC-UC-10-02:** Given validation returns `VALID` or `VALIDATED`, when transaction id, BDT amount, and currency match, then the booking is confirmed.
- **AC-UC-10-03:** Given validation returns a failed status, when the notification is processed, then no booking is confirmed.
- **AC-UC-10-04:** Given the validated amount differs from the booking fare, when the notification is processed, then confirmation is rejected and no ticket is issued.
- **AC-UC-10-05:** Given the validated currency is not BDT, when the notification is processed, then confirmation is rejected.
- **AC-UC-10-06:** Given payment succeeds and the hold is active, when confirmation completes, then one booking reference is assigned.
- **AC-UC-10-07:** Given no validated payment success exists, when a ticket is requested, then the system shows that payment is not validated.

## UC-11 — Release seats after failure, cancel, or hold expiry

- **AC-UC-11-01:** Given a payment failure notification is validated, when it is processed, then held seats become available and no ticket is issued.
- **AC-UC-11-02:** Given a payment cancel notification is validated, when it is processed, then held seats become available and the booking is marked cancelled.
- **AC-UC-11-03:** Given a hold expiry time has passed, when availability, hold, checkout, or IPN processing next runs, then its seats are released.
- **AC-UC-11-04:** Given a stale release attempt targets a seat owned by a newer hold, when cleanup runs, then the newer hold remains held.
- **AC-UC-11-05:** Given any failure or expiry outcome, when the user is notified, then no refund is shown or initiated.

## UC-12 — Generate digital ticket and booking reference

- **AC-UC-12-01:** Given a booking is confirmed, when the ticket is generated, then it has one unique uppercase booking reference.
- **AC-UC-12-02:** Given the ticket is viewed, when its fields are checked, then it shows train details, named passenger, seats, total paid, and payment status.
- **AC-UC-12-03:** Given two confirmed bookings, when references are compared, then no duplicate reference exists.
- **AC-UC-12-04:** Given a booking is not confirmed, when a ticket is requested, then no ticket is shown.

## UC-13 — Send booking confirmation email

- **AC-UC-13-01:** Given a booking is confirmed, when confirmation completes, then one email attempt is made to the registered email address.
- **AC-UC-13-02:** Given the email is opened, when its content is checked, then it contains booking reference, train details, named passenger, seats, and total paid.
- **AC-UC-13-03:** Given SMTP delivery succeeds, when the booking is inspected, then email status is `sent`.
- **AC-UC-13-04:** Given SMTP delivery fails, when the booking is inspected, then the booking remains confirmed and email status is `failed`.
- **AC-UC-13-05:** Given more than one email attempt is triggered, when deduplication is checked, then only one confirmation email attempt is recorded.

## UC-14 — View digital ticket

- **AC-UC-14-01:** Given a Passenger owns a confirmed booking, when they open its ticket, then the ticket fields are displayed.
- **AC-UC-14-02:** Given another Passenger guesses the reference, when they open the ticket, then access is denied and booking data is not exposed.
- **AC-UC-14-03:** Given an Operator or Admin opens any ticket, when the page loads, then it is read-only with no edit controls.
- **AC-UC-14-04:** Given the ticket is displayed, when times and money are checked, then times are in Bangladesh timezone and money is in BDT.

## UC-15 — View own booking history

- **AC-UC-15-01:** Given a Passenger has confirmed bookings, when they open history, then only their own bookings are listed.
- **AC-UC-15-02:** Given history records are displayed, when a record is inspected, then it shows reference, train details, named passenger, seats, total paid, and confirmation status.
- **AC-UC-15-03:** Given a Passenger has no bookings, when history is opened, then an empty state is shown.
- **AC-UC-15-04:** Given an unauthenticated visitor opens history, when the request is processed, then access is denied.

## UC-16 — Create train with fixed fare

- **AC-UC-16-01:** Given an Operator or Admin, when they submit a valid train number, name, route, and fare, then the train is created.
- **AC-UC-16-02:** Given a train number already exists, when submission occurs, then the system rejects the duplicate.
- **AC-UC-16-03:** Given a fare value is zero, negative, or non-integer BDT, when submission occurs, then the system rejects it.
- **AC-UC-16-04:** Given a Passenger attempts to create a train, when the request is processed, then access is denied.
- **AC-UC-16-05:** Given the train form is displayed, when capacity fields are checked, then no editable capacity field exists.

## UC-17 — Manage schedules and generate trips

- **AC-UC-17-01:** Given an Operator or Admin creates a schedule, when valid weekday rules and times are submitted, then the schedule is stored.
- **AC-UC-17-02:** Given a schedule exists, when trips are generated for a date range, then only matching weekday dates produce trips.
- **AC-UC-17-03:** Given a trip is generated, when its seats are counted, then exactly 100 seats numbered 1–100 exist.
- **AC-UC-17-04:** Given a trip is generated, when its fare is compared with the train fare, then the trip contains a snapshot of the train fare.
- **AC-UC-17-05:** Given a train fare is later edited, when an older trip is checked, then the older trip keeps its original fare snapshot.
- **AC-UC-17-06:** Given invalid dates are submitted, when generation is requested, then no trips are created.

## UC-18 — View all bookings read-only

- **AC-UC-18-01:** Given an Operator or Admin opens staff bookings, when the page loads, then all bookings are listed.
- **AC-UC-18-02:** Given a trip filter is applied, when the list reloads, then only that trip's bookings are shown.
- **AC-UC-18-03:** Given the staff bookings view is displayed, when controls are checked, then no create, edit, cancel, or refund control exists.
- **AC-UC-18-04:** Given a Passenger opens the staff bookings view, when the request is processed, then access is denied.

## UC-19 — Manage stations and routes

- **AC-UC-19-01:** Given an Admin submits a unique station code, name, and city, when saved, then the station is created.
- **AC-UC-19-02:** Given an Admin submits a duplicate station code, when saved, then the system rejects it.
- **AC-UC-19-03:** Given an Admin creates a route, when it has at least two distinct ordered stations, then the route is created.
- **AC-UC-19-04:** Given a route has repeated stations or fewer than two stops, when submitted, then the system rejects it.
- **AC-UC-19-05:** Given an Operator attempts station or route management, when the request is processed, then access is denied.

## UC-20 — Manage users and roles

- **AC-UC-20-01:** Given an Admin opens user management, when the page loads, then users and current roles are listed.
- **AC-UC-20-02:** Given an Admin changes a user to `operator`, when the change is saved, then the user's role is updated.
- **AC-UC-20-03:** Given an Admin changes a user to `admin`, when the change is saved, then the user's role is updated.
- **AC-UC-20-04:** Given an Operator attempts a role change, when the request is processed, then access is denied.
- **AC-UC-20-05:** Given an invalid role value is submitted, when the request is processed, then the system rejects it.

## UC-21 — View exceptions

- **AC-UC-21-01:** Given a validated payment arrived after hold expiry, when Admin opens exceptions, then the booking is listed with an exception reason.
- **AC-UC-21-02:** Given the exception is displayed, when actions are checked, then no refund, edit, or ticket-issue action exists.
- **AC-UC-21-03:** Given no exceptions exist, when Admin opens exceptions, then an empty state is shown.
- **AC-UC-21-04:** Given a non-Admin opens exceptions, when the request is processed, then access is denied.

## UC-22 — Deduplicate repeated payment notifications

- **AC-UC-22-01:** Given a validation id was already processed, when the same notification is received again, then the system returns success without confirming again.
- **AC-UC-22-02:** Given a duplicate notification is processed, when email attempts are counted, then no second email is sent.
- **AC-UC-22-03:** Given a new validation id is received, when it is processed, then the normal validation flow runs.
- **AC-UC-22-04:** Given an IPN lacks a validation id, when it is received, then the system rejects it.
