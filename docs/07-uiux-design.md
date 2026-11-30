# UI/UX Design — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Version | 2.0 — public-search, named-passenger, SSLCommerz update |
| Date | 28 November 2026 |
| Status | Authoritative design |
| Frontend | React JavaScript, Tailwind CSS, Shadcn UI where appropriate |
| Currency / country | BDT / Bangladesh |
| Time zone | `Asia/Dhaka` |

---

## 1. Design goals

1. A beginner can understand every screen without railway-domain training.
2. Public visitors can browse trips and seats before creating an account.
3. The seat picker is the centre of the experience: 100 numbered seats, no coach layout.
4. Users always know whether they are browsing, holding, paying, or confirmed.
5. The fictional nature of the app and the sandbox payment mode are visible everywhere relevant.
6. No screen asks for card details; SSLCommerz owns the payment form.
7. Staff screens are simple and read-only where possible.

---

## 2. Global layout

### 2.1 Persistent elements

| Element | Behaviour |
| --- | --- |
| Fictional-data banner | Top of every page: “Fictional educational demo — not real railway tickets.” |
| Header | App name, Search, My Bookings (logged in), role badge (logged in), Log in/Log out. |
| Role badge | Shows `Passenger`, `Operator`, or `Admin` for logged-in users. |
| Footer | README/docs note; repeats fictional-data disclaimer. |
| Toast area | Success, error, and hold-expiry messages. |

### 2.2 Responsive rules

| Width | Behaviour |
| --- | --- |
| 1366×768 | Two-column layout for search results and seat grid. |
| 375 px | Single-column stack; seat grid becomes 5 columns × 20 rows. |
| All | No horizontal page scrolling. |

### 2.3 Component approach

Use Tailwind for layout and spacing. Use only a small set of Shadcn UI components:

- Button
- Card
- Input
- Label
- Select
- Table
- Badge
- Alert
- Dialog (hold expiry and seat conflict)

Do not add a complex design system or extra UI packages beyond what Shadcn components require.

---

## 3. Visual language

| State | Colour | Label |
| --- | --- | --- |
| Available seat | Green | Available |
| Selected by me | Blue | Selected |
| Held by another user | Amber | Held |
| Booked | Gray/red | Booked |
| Pending booking | Amber badge | Pending payment |
| Confirmed | Green badge | Confirmed |
| Failed/cancelled/expired | Red/gray badge | Failed / Cancelled / Expired |

Use text labels in addition to colour so the UI remains understandable for colour-blind users.

---

## 4. Page inventory

| Page | Route | Access | Purpose |
| --- | --- | --- | --- |
| Home / Search | `/` | Public | Search trips. |
| Search results | `/search` | Public | List matching trips. |
| Seat selection | `/trips/:tripId/seats` | Public view | 10×10 seat grid; login required to hold. |
| Login | `/login` | Public | Better Auth sign-in. |
| Register | `/register` | Public | Better Auth sign-up; role is Passenger. |
| Passenger details | `/booking/details` | P | Enter one named passenger. |
| Payment waiting | `/booking/payment` | P | Show hold countdown and Pay button. |
| Payment success return | `/booking/success` | P | Fetch authoritative status. |
| Payment failed return | `/booking/failed` | P | Fetch authoritative status. |
| Payment cancelled return | `/booking/cancelled` | P | Fetch authoritative status. |
| Ticket | `/tickets/:reference` | P/O/A | Digital ticket. |
| My bookings | `/bookings` | P | Own booking history. |
| Staff bookings | `/staff/bookings` | O/A | Read-only booking list. |
| Admin users | `/admin/users` | A | Better Auth user list and role change. |
| Admin catalogue | `/admin/catalogue` | O/A | Stations, routes, trains, schedules, trips, fares. |
| Admin exceptions | `/admin/exceptions` | A | Late-payment exceptions. |
| Not found | `*` | All | Friendly 404. |

Operators do not see Admin-only navigation items. Passengers do not see staff links. Public visitors see Search only.

---

## 5. Public flows

### 5.1 Search without login

1. Public visitor opens `/`.
2. Selects From and To from stations.
3. Chooses a journey date.
4. Sees matching trips with fixed fare and available-seat count.
5. Clicks **View seats** without being asked to log in.

Validation messages:

- Same origin/destination: “Choose two different stations.”
- Missing date: “Select a journey date.”
- No results: “No trips found for this date. Try another date.”

Result card shows:

- Train number and name
- Departure and arrival in BD time, with `+1 day` where applicable
- Fixed fare in BDT
- Available seat count

Primary action: **View seats**.

### 5.2 Public seat viewing

- Trip summary card at top.
- 10×10 grid of numbered buttons 1–100 on desktop.
- On mobile, 5 columns × 20 rows using the same numbers.
- Available, held, booked states are visible.
- Buttons are not selectable for public visitors.
- A clear panel says: “Log in to select seats and book.”

No account is required to see availability.

---

## 6. Passenger flows

### 6.1 Registration and login

1. User opens `/register`.
2. Enters name, email, password.
3. No role selector is shown.
4. On success, redirected to `/`.
5. `/login` uses Better Auth sign-in; after login the app fetches a JWT for protected API calls.

Copy note: “Public accounts are Passenger accounts. Staff access is granted by an Admin.”

### 6.2 Seat selection

Available only after login.

Interaction rules:

1. Clicking an `available` seat toggles it to `selected`.
2. Clicking a `selected` seat deselects it.
3. `held` and `booked` seats are disabled.
4. User must select at least one seat.
5. Continue button shows count and fare: “Continue with 2 seats — 1,240 BDT”.

Conflict handling:

- If backend returns `SEAT_TAKEN` or `PARTIAL_SEATS`, refresh statuses and show: “Those seats were just taken. Please choose again.”
- No seat is silently reassigned.

### 6.3 Named passenger details

Fields:

- Passenger name (required)
- Contact email (required, prefilled from account)
- Contact phone (required)
- ID last four digits (optional)

Rules and copy:

> Enter the name of the person travelling. The booking account holder may be someone else. One ticket contains one named passenger.

No age, gender, full ID, or card field.

Submit action: **Hold seats**.

### 6.4 Payment waiting

Shows:

- Selected seats
- Named passenger
- Fixed fare and total payable in BDT
- Countdown based on server `expiresAt`
- **Pay with SSLCommerz** button

Rules:

- Countdown is a UX hint only; the server decides expiry.
- If hold expires, show Dialog: “Your reservation expired. Please select seats again.”
- Button creates an SSLCommerz sandbox session and redirects to `GatewayPageURL`.
- Cancel return shows: “Payment was not completed.”

Payment page copy:

> This is an SSLCommerz sandbox payment. No real money is charged.

### 6.5 Payment return

Success/fail/cancel pages fetch authoritative status from the backend.

| Backend status | Screen |
| --- | --- |
| `confirmed` | “Booking confirmed” with link to ticket. |
| `pending_payment` | “Payment not validated yet” with refresh button. |
| `failed` | “Payment failed — no ticket issued.” |
| `cancelled` | “Payment cancelled — no ticket issued.” |
| `expired` | “Reservation expired.” |

A manually opened success URL never confirms a booking.

### 6.6 Ticket

Shows:

- Booking reference
- Booking and payment status badges
- Train number and name
- Journey date and times in BD time
- Origin and destination
- The one named passenger
- Contact details
- Seat numbers
- Fixed fare and total paid in BDT
- Confirmation status

No Cancel, Amend, or Refund button appears.

### 6.7 Booking history

Passenger history lists newest first with:

- Booking reference
- Train number and name
- Journey date, origin, and destination
- Named passenger
- Seat numbers
- Total paid
- Confirmation status

Clicking a row opens the ticket. History shows only the logged-in buyer's bookings.

---

## 7. Operator screens

### 7.1 Catalogue

Tabs:

1. Trains
2. Schedules
3. Trips

Actions:

- Create/edit train, including fixed `fareBdt`.
- Create/edit schedule in BD time.
- Generate trips for a date range; system copies the current fare and creates 100 seats.
- View generated trips and seat counts.

Station and route editing is not available to Operator; Admin handles those.

Capacity is never shown as an editable field. A note says: “Each trip always has exactly 100 seats.”

### 7.2 Staff bookings

- Read-only table.
- Filter by trip ID.
- Columns: reference (or “pending”), buyer, named passenger, trip, seats, booking status, payment status, total paid.
- No create, edit, cancel, or refund controls.

---

## 8. Admin screens

### 8.1 Shared catalogue access

Admin has all Operator catalogue tabs plus:

- Stations
- Routes

### 8.2 Users and roles

Table columns: name, email, current role, actions.

Rules:

- Role change control calls Better Auth admin endpoint.
- Only `operator` and `admin` options appear for assignment.
- Changing a user to `passenger` is also allowed to revoke privileges.
- Admin cannot edit passwords in this UI.

### 8.3 Exceptions

Shows bookings flagged by validated payment arriving after hold expiry. Read-only note:

> No refund is available or processed. This is an SSLCommerz sandbox demo with no real money.

---

## 9. Error and empty states

| Situation | Message |
| --- | --- |
| No trips | “No trips found for this date. Try another date.” |
| No available seats | “All seats on this trip are held or booked.” |
| Seat taken | “Those seats were just taken. Please choose again.” |
| Login needed | “Log in to select seats and book.” |
| Hold expired | “Your reservation expired. Please select seats again.” |
| Payment failed | “Payment failed. No ticket was issued.” |
| Payment cancelled | “Payment was cancelled. No ticket was issued.” |
| Email failed | “Ticket created, but confirmation email could not be sent.” |
| Unauthorized | “Please log in to continue.” |
| Forbidden | “You do not have access to this page.” |
| Service unavailable | “The service is temporarily unavailable. Try again shortly.” |

---

## 10. Accessibility

- Every input has a visible label.
- Seat buttons have `aria-label` such as “Seat 12, available”.
- Status is conveyed by text and colour.
- Dialogs can be dismissed with keyboard.
- Focus returns to the triggering button after dialog close.
- Form errors appear next to the related field.
- Contrast follows Tailwind's default accessible palette where possible.

---

## 11. Copy and ethics

Required visible text:

> Fictional educational demo. Not affiliated with Bangladesh Railway. Tickets shown here are not valid for travel.

Payment page text:

> This is an SSLCommerz sandbox payment. No real money is charged.

Registration text:

> Public registration creates a Passenger account only. Staff roles are assigned by an Admin.

Passenger form text:

> One ticket contains one named passenger. You may book for another person.

No screen may claim the ticket is an official railway document.
