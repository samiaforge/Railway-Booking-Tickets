# Project Research — Railway Ticket Booking System

**Status:** Historical domain research, superseded by the final-scope override below. No code has been written.
**Date:** 28 November 2026
**Reference domain:** Bangladesh Railway (BR), used only to understand the problem. This is an **independent educational project** — not affiliated with, endorsed by, or connected to Bangladesh Railway. All fares, rules, train times, and seat layouts used later in the project will be **invented demo data**, not official data.

---

## Final scope override — authoritative

The rest of this document is useful **background reading about the railway domain**, but the following decisions now override any older assumptions in it. If any earlier paragraph conflicts with this section, **this section wins**.

| Topic | Final decision |
| --- | --- |
| Stack | React (JavaScript), Node.js + Express.js, MongoDB Atlas only, Tailwind CSS, Shadcn UI where appropriate, Vercel. No PostgreSQL, SQLite, second database, queue, cache, worker, or microservice. |
| Country, currency and time | Bangladesh context; BDT only; train times displayed in `Asia/Dhaka`; stored timestamps in UTC. |
| Authentication | Better Auth with the MongoDB adapter, admin plugin, and JWT plugin. No custom auth system and no Express sessions. The normal Better Auth session remains primary; the JWT is used for React → Express protected API calls. |
| Roles | Passenger, Operator, Admin. Public registration always creates Passenger. Only Admin can assign Operator/Admin and manage users/roles. |
| Public access | Trip search and seat availability are public and read-only. Login is required only to hold, book, pay, view a ticket, and view booking history. |
| Catalogue permissions | Operator and Admin manage trains, schedules, trips, and fixed fares. Admin alone manages stations and routes and has full visibility, including exceptions. |
| Payment | **SSLCommerz sandbox hosted checkout only.** No live credentials, real money, or card fields in the app. The backend creates the session with a server-side BDT amount, receives IPN at `/api/payments/ipn`, calls the sandbox Order Validation API from the SSLCommerz v4 docs, accepts only `VALID`/`VALIDATED` with matching `tran_id` and amount, and deduplicates `val_id`. Success/fail/cancel return URLs never confirm a booking. |
| Fare model | Fixed fare per train, snapshotted to every generated trip and booking. No fare variation by route, distance, date, or passenger type. |
| Inventory | Exactly 100 seats per scheduled trip, numbered 1–100. Capacity cannot be edited. No classes, quotas, segment reuse, or advanced seat maps. Seat state belongs to the specific trip. |
| Seat selection | Passenger manually selects one or more available numbered seats in a simple 10×10 grid. No auto-assignment. |
| Named passenger | Every booking has exactly one required named passenger. The logged-in buyer may be a different person. Only minimal name and contact details are collected. |
| Holds | Exactly 10 minutes, enforced by the server. Lazy cleanup runs on availability, hold, checkout, and IPN requests only; no always-on worker. |
| Staff booking writes | Staff cannot manually create or amend bookings. Operator/Admin booking views are read-only; Admin also sees late-payment exceptions. |
| Ticket, history and email | Ticket and history show reference, train details, the one named passenger, seats, total paid, and confirmation status. One SMTP confirmation email is sent after validated success; SMTP credentials come from environment variables. |
| Cancellation/refund | Not in MVP. Confirmed tickets cannot be cancelled or amended and no refunds are processed. A validated success after hold expiry is flagged for Admin, not fulfilled or refunded. |
| Deployment and data safety | Vercel frontend and Express backend via Vercel Functions; MongoDB Atlas M0. Better Auth MongoDB adapter runs without transactions; app safety uses single-document atomic updates and unique indexes. |
| Ethics | Fictional data only; not affiliated with Bangladesh Railway; no real ticket claim; no card data stored; minimal personal information. |

**Removed from the final scope:** Stripe Checkout, Stripe test cards and webhook signing, login-required search, per-trip fare entry, editable capacity, multiple named passengers per booking, staff-assisted booking creation/amendment, segment-overlap inventory, seat classes, auto-allocation, quotas, waitlists/RAC, charting, cancellation, refunds, in-app notification centre, real SMS, real-time tracking, mobile apps, advanced analytics, external railway integration, and live payment credentials. Older items are recorded only to prevent regression. The railway-domain items remain background concepts, not project requirements.

---

## How to read this document

This document explains the domain in plain language before we design software. It is written for someone who has never worked on a booking system.

A useful mental model to keep in mind:

> A railway ticket is a **contract** that says: "This named passenger may travel on this specific train, on this specific date, from station A to station B, in this class of accommodation."

Almost all complexity comes from three facts:

1. Seats/berths are **limited** and many people want them at the same time.
2. The **same physical berth can be sold more than once** on one trip, as long as the journey segments do not overlap.
3. Money and seat assignment often happen at **different moments**, and either one can fail.

---

## Quick glossary

| Term | Meaning |
| --- | --- |
| **Station** | A place where trains stop and passengers board/alight (e.g. Dhaka Kamalapur, Chattogram, Sylhet). |
| **Route** | An ordered list of stations a train travels through, with distances between them. |
| **Schedule / timetable** | The planned days and times at each station on a route. |
| **Train** | A named/numbered service, e.g. "Suborno Express, train 704". |
| **Trip / service instance** | One train on one particular date, e.g. "train 704 on 2026-12-05". This is what passengers actually book. |
| **Coach / carriage** | One physical wagon in the train. A train is a chain of coaches. |
| **Rake / coach composition** | The particular set of coaches attached to a trip. It can change from day to day. |
| **Berth** | A sleeping place (lower, middle, upper, side lower, side upper). |
| **Seat** | A sitting place in a chair car. |
| **Class** | Comfort category: AC sleeper, AC chair (Snigdha), First, Shovan, Shulov, etc. |
| **Quota** | A separate bucket of seats reserved for a sales channel or passenger category (counter, online, mobile, etc.). |
| **Segment** | The portion of a trip between two boarding/alighting stations. |
| **Availability** | Whether a seat/berth can still be sold for a given segment. |
| **Hold** | A temporary reservation of a seat while the passenger pays. Not a confirmed booking yet. |
| **Waitlist (WL)** | A queue for seats that are not available yet. Passengers may be promoted if others cancel. |
| **RAC** | "Reservation Against Cancellation" — a middle state between waitlisted and confirmed, used in some railways (mainly Indian Railways): you may board and share a berth, with a chance of upgrade. Useful concept, but not assumed to be a Bangladesh Railway rule. |
| **Chart** | The final passenger list prepared shortly before departure. Some railways freeze changes after chart preparation. |
| **PNR / booking reference** | The unique code used to look up a booking. |
| **E-ticket** | A digital ticket, often with a QR/barcode, shown to staff instead of a paper ticket. |

---

# 1. How a typical railway ticket booking system works

## 1.1 Two worlds: trains and reservations

A railway has two related but separate worlds:

**The physical world (operations):**
- Tracks, stations, signals, locomotives.
- Coaches coupled into a train.
- Drivers, guards, station staff.
- A schedule saying which train should be where and when.

**The information world (ticketing/reservation):**
- A catalogue of stations, trains, routes, and schedules.
- A database of seats/berths for each trip.
- A booking engine that sells those seats.
- Payments, refunds, tickets, notifications.

Our project only models the **information world**. We do not control trains. When our system says "train 704 departs at 16:30", we are storing a **claim about the real world** that may change (delay, cancellation, timetable revision). A good system keeps "planned" and "actual" data separate.

## 1.2 The central job of the system

At its core the system answers four questions:

1. **What can I travel on?** — search trains by origin, destination, and date.
2. **Is there space, and what does it cost?** — show availability and fare by class.
3. **Can I safely take one of those spaces?** — reserve it without selling it to someone else.
4. **What happens if plans change?** — cancel, refund, waitlist, no-show.

## 1.3 Main building blocks

| Building block | Responsibility |
| --- | --- |
| Passenger app / website | Search, select, book, pay, view tickets, cancel. |
| Catalogue service | Stations, trains, routes, schedules, classes, fares. |
| Inventory service | Seats/berths, their states, availability by segment and quota. |
| Booking service | Orchestrates hold → payment → confirmation; owns booking states. |
| Payment service | Talks to a payment gateway; records money movements. |
| Ticket issuance | Generates the ticket with PNR and QR code; idempotent (never issues two different tickets for one booking). |
| Notification service | SMS/email/app message for confirmation, status change, cancellation, refund. |
| Admin / operations panel | Staff create trains, edit schedules, attach coaches, cancel trains, process exceptions. |
| Reporting / audit | Booking trends, revenue, refunds, and a history of every state change. |

## 1.4 The most important domain insight: segment-based inventory

A naive beginner model says:

> "Train 704 has 48 AC berths. If 48 are sold, it is full."

That is wrong for long-distance trains. Consider this trip: Dhaka → Chattogram with intermediate stop Comilla.

- Passenger A books **Dhaka → Comilla** on berth 1.
- Passenger B books **Comilla → Chattogram** on the *same berth 1*.

Both are valid: A leaves the berth at Comilla, B gets on there. The berth is sold twice on one trip because the **segments do not overlap**.

So the real unit of sale is:

> **one berth/seat × one trip date × one segment (board station → alight station) × one quota**

Availability for a journey from X to Y means: "Find a berth that has no existing booking overlapping the interval [X, Y)."

This is the single most important idea in the whole project. It affects the database, the search results, cancellation, and refunds.

A helpful analogy: hotel rooms. The same room can be sold for Monday night and Tuesday night to two different guests. A railway berth can be sold for the Dhaka–Comilla portion and the Comilla–Chattogram portion to two different passengers.

## 1.5 Sales channels and quotas

Real railways rarely have one single pool of seats. Bangladesh Railway sources note that tickets are sold at stations, online, and via mobile, and that a portion is reserved for online/mobile sales (one public source says 10% for online, with 15% of that for mobile — **treat as illustrative; verify before using**).

That means the system has **buckets**:

- Counter/general quota.
- Online quota.
- Mobile-app quota.
- Possibly concessions (senior citizen, student, employee, etc. — more common in Indian Railways; decide whether our project needs any).

A passenger searching online may see "no seats" while the counter quota still has seats, or vice versa. Unallocated quota seats are often released into the general pool shortly before departure.

## 1.6 Availability display vs booking guarantee

These are two different problems:

- **Displaying availability** must be fast. It can be slightly stale (a few seconds old) and cached.
- **Reserving a seat** must be exact. It must check the authoritative database at the moment of booking and use an atomic operation.

A cached seat map saying "available" is an invitation to try, **not a promise**. The promise only exists after a successful reservation step. This distinction prevents most double-booking bugs.

## 1.7 What Bangladesh Railway context tells us

From public sources (see References):

- Bangladesh Railway is state-owned, with East and West zones; the network uses broad, metre, and dual gauges.
- It operates inter-city, mail/express, commuter, shuttle/local, and a few international trains.
- Major hubs include Dhaka Kamalapur, Chattogram, Khulna, Sylhet, Rajshahi.
- Tickets are sold at stations and through an official e-ticketing portal/app. Public sources disagree on the exact advance-booking window (one older source says within four days of departure; modern practice appears different), so the project must not hard-code an unverified rule.
- Classes range from basic unreserved "Shulov" to air-conditioned sleepers. Exact class codes and layouts vary by train.

---

# 2. Passenger booking workflow: from searching trains to receiving a ticket

Here is a typical journey through the system, step by step, with a concrete example.

**Example passenger:** Sadia wants to travel from **Dhaka Kamalapur** to **Chattogram** on **5 December 2026**, in an air-conditioned class.

## Step 1 — Search

Sadia enters:
- From: Dhaka Kamalapur
- To: Chattogram
- Date: 2026-12-05
- (Optional) time window and preferred class

The system resolves station names to IDs, then finds trips whose route contains both stations **in the correct order** and whose schedule runs on that weekday.

Behind the scenes: many trains pass through a station but do not stop there, and some run only on certain days (e.g. "not Sunday", "not Wednesday"). The schedule must store stop-by-stop times and days of operation.

## Step 2 — Review train options

The results list might show train number/name, departure, arrival, duration, classes offered, and "available / waitlist / sold out" per class.

Real public timetables show, for example, multiple Dhaka–Chattogram trains per day (Suborno Express, Sonar Bangla Express, Mohanagar Express, Turna, etc.), some daily and some on selected weekdays. Train numbers often come in up/down pairs (e.g. 701 one way, 702 the other). Our demo can copy this *pattern*, not the real data.

## Step 3 — Choose class and quota

Sadia picks "AC seat" (or Snigdha, or AC berth for an overnight train). The system shows:
- fare for that class and segment,
- availability count,
- quota she is eligible for (e.g. online quota),
- child/concession rules if applicable.

## Step 4 — Add passengers

Sadia enters passenger details: name, age, gender, ID/document number if required. These details are often copied from a saved passenger profile.

Important edge case: the same passenger must not be booked twice on overlapping trips. The system should check for duplicates too.

## Step 5 — Select seats/berths (or let the system assign)

Two possible product styles:

- **Assigned-seat style:** the passenger sees a coach/seat map and picks a seat.
- **Auto-allocation style:** the passenger only picks a class; the system assigns a berth later (common for sleepers).

For a beginner project, auto-allocation is simpler and closer to how many Indian/South Asian sleeper bookings behave. If we show a seat map, we must handle seat preferences (lower berth, window) carefully — they are preferences, not guarantees, unless we explicitly assign them.

## Step 6 — Hold the inventory

When Sadia clicks "Book", the system does **not** immediately create a ticket. It first creates a **hold**:

- Atomically change the chosen seat/berth from `AVAILABLE` to `HELD` for this user only if it is still available for that segment.
- Give the hold an ID, creation time, and expiry time (e.g. 5–10 minutes — a product decision).
- Create a booking record in `PENDING_PAYMENT` state.

Only one person can win a given seat. If two people try at the same instant, one succeeds; the other is told the seat was just taken.

## Step 7 — Pay

Sadia pays through a simulated gateway. The payment service records an attempt. Cases:

- Success → continue.
- Failure → release the hold and mark booking `FAILED`.
- Timeout/unknown → keep the booking in an ambiguous state until reconciliation decides. Never guess.
- Hold expires while payment is in flight → define a rule (e.g. auto-refund if payment later succeeds).

For the educational project we can simulate payment with a "Pay" / "Fail" button and no real money.

## Step 8 — Confirm and issue the ticket

After payment success:

- Move the hold to `CONFIRMED`; seat state becomes `SOLD` for that segment (or booked in the trip's seat inventory).
- Generate a **PNR / booking reference**.
- Generate the ticket with passenger names, train, date, stations, coach/berth (if assigned), fare, and a QR code.
- Send notification (email/SMS/app).

Ticket issuance must be **idempotent**: if the confirmation message is retried, the passenger still gets one ticket, not two.

## Step 9 — Waitlist / RAC branch (if we support it)

If no seats are available, the system can offer:

- **Waitlist:** booking gets a waitlist number (WL1, WL2, ...). It may be promoted automatically when confirmed passengers cancel. If it never confirms, the payment is auto-refunded.
- **RAC:** booking allows boarding but may involve a shared berth until a full berth frees up. This is an Indian Railways concept; include only if we deliberately model it.

If we do not implement waitlists in v1, an honest "No seats available" message is better than a fake queue.

## Step 10 — Before departure and travel

Some systems prepare a **chart** (final passenger list) a few hours before departure. After charting:
- cancellations may be restricted,
- boarding point changes may be frozen,
- final berth allocations become visible.

On the day of travel the passenger shows the e-ticket/QR and ID to staff. Our project may include a simple "check-in / ticket scan" screen as an optional admin feature; it is not required for the core booking flow.

## Step 11 — After travel or cancellation

The booking ends in one of these states:
- `COMPLETED` (journey happened),
- `CANCELLED` (passenger cancelled, with refund),
- `TRAIN_CANCELLED` (railway cancelled, usually full fare refund),
- `NO_SHOW` (passenger did not travel — usually no refund),
- `WAITLIST_NOT_CONFIRMED` (auto-cancelled and refunded).

## 2.1 The booking lifecycle as a simple state machine

```
SEARCHING → SELECTED → HELD → PAYMENT_PENDING → CONFIRMED → COMPLETED
                         │          │               │
                         │          │               ├→ CANCELLED → REFUNDED
                         │          │               └→ WAITLISTED → CONFIRMED / REFUNDED
                         │          └→ PAYMENT_FAILED → RELEASED
                         └→ HOLD_EXPIRED → RELEASED
```

This is a **conceptual diagram**, not code. The practical lesson: a booking is a lifecycle, not a single `booked = true/false` flag.

---

# 3. How trains, stations, routes, schedules, coaches, and seats work together

## 3.1 The hierarchy

Think of the domain as nested boxes:

```
Station
  └── Route (ordered stations + distances)
        └── Train (number + name, e.g. 704 Suborno Express)
              └── Schedule (which weekdays, times at each stop)
                    └── Trip (train 704 on 2026-12-05)
                          └── Coach composition (which coaches are attached)
                                └── Coach (one physical carriage, e.g. AC coach B2)
                                      └── Class layout (AC_B, S_CHAIR, ...)
                                            └── Seats / Berths (A1, A2, ...)
                                                  └── Segment bookings (who occupies it where)
```

## 3.2 Each concept in plain language

**Station** — has an ID, code/name, city, and maybe zone. Some stations are junctions; some are small halts. In Bangladesh Railway sources, 489 stations were serviced in 2015 and 515 stations are cited in a later overview — numbers change, so seed only a handful in the demo.

**Route** — an ordered list of stops, e.g.:

| Stop order | Station | Distance from origin (km, illustrative) |
| --- | --- | --- |
| 1 | Dhaka Kamalapur | 0 |
| 2 | Comilla | 100 |
| 3 | Laksam Junction | 130 |
| 4 | Chattogram | 320 |

Routes matter because availability is computed **between two stops in this order**. A passenger cannot book Chattogram → Comilla on a Dhaka → Chattogram train.

**Train** — the identity: number, name, type (inter-city/express/local), operator, gauge compatibility. Trains are often paired: an "up" and "down" service with consecutive numbers.

**Schedule** — the plan: which days it runs and the arrival/departure time at each stop. Public example: an inter-city train departing Dhaka 07:45 and reaching Chattogram 13:35, or an overnight service departing 23:15 and arriving 05:15 next day. Times crossing midnight are normal and must be stored as absolute date-times, not just "05:15".

**Trip (service instance)** — the schedule applied to a real date. This is the thing passengers book. "Suborno Express" is a train; "Suborno Express on 5 Dec 2026" is a trip. Seats belong to the trip, not to the abstract train.

**Coach composition / rake** — the specific coaches attached to a trip. A train may normally have two AC coaches, but on a busy day a third may be added, or a coach may be withdrawn for maintenance. Long-distance Bangladeshi inter-city trains often include a restaurant car and power car in the middle. Our system should store composition per trip, with a reusable template as the default.

**Coach** — has a number/letter (e.g. "AC coach B1"), a class, and a layout.

**Class layout** — defines how many seats/berths exist and how they are numbered. Layouts vary: broad-gauge chair cars may have 5 seats per row, metre-gauge 4; sleeper compartments may have 2 or 4 berths.

**Seat/berth** — the sellable unit. It has an ID, number (e.g. "Lower 12", "A1"), type, and possibly position (window/aisle, lower/middle/upper).

## 3.3 Bangladesh Railway classes as a domain example

Public sources describe these accommodation types (names/codes vary by source; use as *inspiration only*):

| Class (common label) | Code seen publicly | What it means for the system |
| --- | --- | --- |
| AC berth | AC_B | Air-conditioned sleeper, 2- or 4-berth compartments, bedding. Sold as individual berths. |
| AC seat | AC_S | Air-conditioned seat, sometimes a sleeper compartment used in "day mode" with more passengers than berths. Important: capacity of a compartment changes by time/class rules. |
| Snigdha | SNIGHDA | AC reclining chair, reserved, often 2+2 layout. |
| First class berth | F_BERTH | Non-AC sleeping berths, usually 4-berth compartments. |
| First class seat | F_SEAT | Non-AC reserved chair, e.g. 2+3 layout on broad gauge. |
| Shovan Chair | S_CHAIR | Reserved second-class reclining chair, popular middle-budget option. |
| Shovan | SHOVAN | Reserved but more basic seating. |
| Shulov | SHULOV | Cheapest, often unreserved/crowded, mainly local/short-distance. Entry guaranteed, seat not necessarily. |

Product implications:

- Different classes need **different layouts and capacity rules**.
- Some classes are **reserved**, some are effectively **unreserved/count-based**.
- Fare depends on class, distance/segment, train type, and passenger category (children: one public travel guide says under 3 free, 3–9 half fare, 10+ adult — verify before using).
- Not every train offers every class. Search results must show only classes actually attached to that trip.

## 3.4 Gauge and compatibility (domain detail, optional in v1)

Bangladesh Railway historically has broad gauge in the west, metre gauge in the east, and dual gauge links via the Jamuna Bridge. A train can only run on compatible track. For our project we can store `gauge` on trains/routes as descriptive data. We do **not** need to simulate track topology unless we deliberately want a "route feasibility" feature.

## 3.5 A worked example of segment inventory

Trip: 704 Dhaka → Comilla → Chattogram, AC coach with berth A1.

| Booking | Segment | State |
| --- | --- | --- |
| Passenger 1 | Dhaka → Comilla | Confirmed on A1 |
| Passenger 2 | Comilla → Chattogram | Confirmed on A1 |

Now a new search for **Dhaka → Chattogram** on A1 must say **unavailable**, because the requested interval overlaps both bookings. A search for **Dhaka → Comilla** still finds A1 unavailable (booking 1). A search for **Comilla → Chattogram** also finds A1 unavailable (booking 2).

If Passenger 1 cancels, the Dhaka → Comilla portion of A1 opens again, but Dhaka → Chattogram remains blocked by Passenger 2. This is exactly why cancellation must release **segment-level** inventory, not just flip a whole seat to "available".

---

# 4. How seat availability and booking work

## 4.1 Two inventory models

**Model A — Assigned seats/berths.** Each seat has an identity and a state. Reservation means acquiring a specific unit. This matches reserved classes (AC, Snigdha, First, Shovan Chair).

**Model B — Capacity count / unreserved.** There is no specific seat; only "how many more people may board" (Shulov/general). Reservation means safely decrementing a counter.

The correctness rule is the same in both: **never oversell**. The mechanics differ. For a beginner project, start with Model A because it teaches holds, locking, and seat maps clearly.

## 4.2 Availability calculation

For a trip and class, availability for origin X → destination Y is computed by:

1. Find all seats/berths in that class for that trip.
2. Exclude seats already sold/held for any segment that overlaps [X, Y).
3. Exclude seats blocked by quota rules for this user/channel.
4. Count or list what remains.

Overlap rule: booking [board, alight) overlaps request [X, Y) if `booking.board < Y` and `booking.alight > X`. Using "half-open" intervals avoids the classic bug where a passenger alighting at Comilla is treated as blocking a new passenger boarding at Comilla.

## 4.3 The double-booking race condition

The most famous bug in booking systems:

1. Two users see seat A1 as available.
2. Both click Book at nearly the same time.
3. The application checks "available?", then writes "sold" — but those are two separate steps.
4. Both writes succeed. A1 is sold twice.

An application-level `if available then book` check can never fully fix this, because the check and the write are not atomic.

The fix is to make the transition **atomic** at the database level: change A1 from `AVAILABLE` to `HELD` only if its current state is still `AVAILABLE`. Only one request can succeed; the other gets zero affected rows and must show "just taken, please choose another".

Other mechanisms with the same goal:
- row-level locks (`SELECT ... FOR UPDATE`) held only for the short reservation transaction,
- optimistic concurrency with a version number,
- unique constraints as a final safety net.

Important: never hold a database lock while the user spends minutes paying. Use a hold record instead.

## 4.4 Holds and expiry

A hold is a small durable record: hold ID, owner, seat(s), trip, segment, creation time, expiry time, and state.

Seat lifecycle:

```
AVAILABLE → HELD → CONFIRMED
              └→ EXPIRED → AVAILABLE
              └→ PAYMENT_FAILED → AVAILABLE
```

Rules:

- The client's countdown timer is only a UX hint. The **server** enforces expiry using its own clock.
- An expiry worker must release the seat **only if the seat still belongs to that specific hold**. Otherwise a slow/duplicated expiry job could release a seat that a newer hold already owns — a subtle way to steal a seat from a legitimate buyer.
- Expiry must be safe even if the worker runs twice or crashes midway (idempotent).

## 4.5 Multiple passengers in one booking

If Sadia books three seats together, the system should acquire **all three in one transaction** or none. Acquiring one by one and discovering the third is unavailable leaves two awkwardly held seats.

Also, concurrent requests touching overlapping seats should acquire locks in a **deterministic order** (e.g. sorted seat ID) to avoid deadlocks.

## 4.6 Idempotency

A user double-clicks Book, or their phone retries after a network timeout. The system must not create two holds or two bookings.

Solution: the client sends a unique **idempotency key** with the request. The server stores it. A retry with the same key returns the original result instead of running the booking again. This matters as much as preventing double-booking between different users.

## 4.7 Booking states and waitlists

Separate three related lifecycles:

- **Hold:** ACTIVE → CONFIRMED / EXPIRED / RELEASED.
- **Booking:** PENDING → PAYMENT_PENDING → CONFIRMED / WAITLISTED / CANCELLED / FAILED.
- **Payment:** PENDING → SUCCEEDED / FAILED / REFUNDED.

Keeping them separate makes ambiguous cases understandable. For example: "payment succeeded but the hold expired" is explainable only if hold state and payment state are distinct.

Waitlist promotion, if implemented:
1. A confirmed passenger cancels.
2. System finds the earliest eligible waitlisted booking for the same trip/class/segment/quota.
3. It assigns the released seat, changes status to CONFIRMED, and notifies the passenger.
4. If payment was already collected for the waitlist ticket, nothing more is charged. If not confirmed by departure, payment is auto-refunded.

RAC, if implemented, adds shared-berth rules and is deliberately more complex. Recommend leaving it out of v1.

## 4.8 Fairness and peak load

When a popular train's booking window opens, traffic can spike far above normal. Read traffic (browsing availability) can be cached. Write traffic (reserving) must be paced and protected.

Techniques used in real systems:
- cache availability/read models,
- rate limiting or a virtual waiting room,
- keep the reservation path small and authoritative,
- process notifications asynchronously.

For our educational project, a simple rate limit and a small simulated load test are enough to demonstrate awareness.

---

# 5. How cancellations and refunds work

## 5.1 Who cancels, and why

| Situation | Typical outcome |
| --- | --- |
| Passenger cancels well before departure | Partial or full refund depending on policy; seat released for resale. |
| Passenger cancels close to departure | Higher deduction or no refund. |
| Railway cancels the train | Full fare refund; passenger notified automatically. |
| Waitlisted ticket never confirms | Automatic full refund of fare. |
| Passenger does not show up | Usually no refund; seat may be resold after departure at intermediate stations if rules allow. |
| Partial cancellation (one of several passengers) | Only that passenger's fare refunded; the rest of the booking stays confirmed. |
| Failed/duplicate payment | Reverse the payment; no ticket should be issued. |

## 5.2 Bangladesh Railway context — important uncertainty

Public sources disagree:

- A Wikipedia summary says full refunds (excluding clerical charges) are available up to **two days before departure**.
- An independent 2026 guide describes tiered deductions: roughly **75%** refund more than 48 hours before departure, **50%** at 24–48 hours, **25%** at 6–24 hours, and **no refund** less than 6 hours before or after departure, with the online service charge non-refundable.
- Both agree that if the **railway cancels the train**, the passenger gets the fare back in full, and that money returns to the original payment method.

These are **not official rules for this project**. They are examples of how policy engines work. The final refund schedule must be an explicit, configurable product decision (see Questions section). Official e-ticket portals should always be treated as the source of truth in real life.

## 5.3 The cancellation flow

1. Passenger opens "My bookings" and selects a ticket.
2. System verifies identity/OTP and checks eligibility (time before departure, booking state, chart status).
3. System calculates: fare, deduction, non-refundable fee, refund amount.
4. System changes the booking to `CANCELLED`/`REFUND_PENDING`.
5. System releases the **segment-level** inventory so the berth can be resold for those portions.
6. System asks the payment provider to refund to the original payment method.
7. System records the refund result and sends a notification.
8. If refund fails, it goes to a retry/reconciliation queue — not silently forgotten.

## 5.4 Refund money mechanics

Define these fields clearly in the design later:

- `fare_paid` — base ticket price.
- `service_charge` — often non-refundable.
- `deduction` — depends on time until departure and policy.
- `refund_amount = fare_paid - deduction` (service charge excluded).
- `refund_status` — PENDING / SUCCESS / FAILED / MANUAL_REVIEW.
- `refund_reference` — provider's transaction ID.

Refunds must be **idempotent**: clicking Cancel twice or retrying a failed API call must never issue two refunds. Use a unique refund reference and a state machine.

## 5.5 Refunds caused by the railway

If staff cancel a train or a major delay is declared:

- All confirmed bookings on that trip become `TRAIN_CANCELLED`.
- Full fare is refunded automatically (per public sources).
- Passengers are notified proactively.
- Waitlisted bookings are cancelled and refunded too.
- Inventory for the trip is frozen — no new bookings.

This is different from passenger cancellation and should be a separate admin action with its own audit trail.

## 5.6 Chart-related edge case

If a railway freezes the passenger list shortly before departure, cancellations after that point may be rejected or handled only at the station. Our system needs a configurable `chart_prepared_at` timestamp per trip and a rule for what cancellation means after it. If we skip charting in v1, say so explicitly.

---

# 6. Common problems and edge cases in railway booking systems

## 6.1 Domain edge cases

| Problem | Why it happens | What the system must decide |
| --- | --- | --- |
| **Overlapping segments** | Same berth legitimately sold twice on non-overlapping portions. | Store bookings per segment; compute overlaps correctly at [board, alight) boundaries. |
| **Intermediate boarding** | Passenger boards at stop 2, not origin. | Search and ticket must show boarding point; fare is for that segment only. |
| **Midnight arrival** | Overnight train departs 23:15, arrives 05:15 next day. | Store absolute date-times; display "+1 day" clearly. |
| **Weekly holidays** | Train runs "not Sunday" / "not Wednesday". | Schedule needs day-of-week rules; a calendar date may have no trip. |
| **Special/retimed trains** | Timetable changes, extra trains, withdrawn trains. | Trip data must be editable with an audit trail; never silently rewrite old tickets. |
| **Coach substitution** | A coach is swapped before departure. | Keep template composition vs actual composition; ticket may show new coach/berth. |
| **Class capacity quirks** | AC seat compartments may carry more people in day mode than berths suggest. | Model capacity per class/layout rule, not per physical berth count alone. |
| **Duplicate passengers** | Same person booked twice on overlapping journeys/dates. | Validate at booking time (decide if it is blocked or just warned). |
| **Child fares** | Free/half/full based on age thresholds. | Store date of birth or age band; confirm actual rules before implementing. |
| **Unreserved classes** | Entry guaranteed, seat not. | Use count-based inventory; do not promise a seat number. |
| **Quota leakage** | Online quota unsold while general quota full. | Define automatic quota release time and rules. |
| **International services** | Different time zones and border procedures. | Out of scope for v1; if included, store times per station timezone explicitly. Bangladesh is UTC+6 with no DST. |
| **Name/ID variations** | Spelling differences, multiple ID types. | Keep passenger identity separate from booking; decide what ID is required. |
| **No-shows** | Passenger never boards. | Decide whether seat becomes resellable at departure or at next stop. |

## 6.2 Technical edge cases

| Problem | Why it happens | Mitigation pattern |
| --- | --- | --- |
| **Double booking** | Concurrent read-check-write. | Atomic conditional state transition; unique constraints; authoritative check at reservation time. |
| **Stale availability** | Cached seat map. | Display may be stale; reservation never trusts cache. |
| **Abandoned holds** | User closes the app during payment. | Server-side hold expiry with identity-scoped release. |
| **Late payment after expiry** | Payment provider responds after hold expired. | Explicit policy: confirm if possible, otherwise auto-refund; never leave ambiguous. |
| **Double click / retry** | Network retries. | Idempotency keys on booking, payment, and refund requests. |
| **Partial multi-seat failure** | Third seat taken while first two held. | Acquire all seats in one transaction, deterministic lock order. |
| **Duplicate ticket issue** | Notification/confirmation retried. | Idempotent ticket generation keyed by booking ID. |
| **Double refund** | Cancel clicked twice, refund API retried. | Refund state machine and unique refund reference. |
| **Refund provider failure** | Gateway down. | Retry queue + manual review; booking state shows "refund pending" honestly. |
| **Clock skew** | Client timer disagrees with server. | Server clock is authoritative; client timer is display only. |
| **Money rounding** | Percentage deductions produce fractions. | Decide currency minor units and rounding rule up front. |
| **Deadlocks** | Two bookings lock overlapping seats in different orders. | Always lock seats in sorted order. |
| **Timetable edits after booking** | Staff change times. | Snapshot key ticket facts at booking time; show "schedule changed" notices. |
| **High traffic spike** | Booking window opens. | Cache reads, rate-limit writes, queue non-critical work. |
| **Fraud/OTP abuse** | Someone cancels or views someone else's ticket. | Authenticate, OTP for sensitive actions, never expose PNR in public APIs. |
| **Privacy** | Passenger names, IDs, phones. | Store minimal data, hash/encrypt where appropriate, restrict admin access, define retention. |

## 6.3 Product/operational edge cases

- **Cancellation waves:** many cancellations just before a deadline create a burst of inventory changes and waitlist promotions. These tasks should be queued and idempotent.
- **Overbooking temptation:** some airlines deliberately oversell; railways generally should not for reserved classes. Decide: we will **never oversell** reserved inventory.
- **Manual overrides:** real station staff may seat people manually. If staff tools are in scope, log every override with actor and reason.
- **Data accuracy:** public train times and fares change. Demo data must be clearly labelled fictional.
- **Timezone:** site operates in Bangladesh time (UTC+6, no daylight saving). Store timestamps with timezone and display consistently.
- **Legal/compliance:** an educational project should not collect real payment card data or real national ID numbers. Simulate both.

---

# Assumptions already made in this research

These are working assumptions, not decisions carved in stone:

1. The project is **independent and educational**; no integration with Bangladesh Railway systems.
2. All trains, stations, fares, schedules, and rules in the app will be **fictional demo data** inspired by the domain.
3. The first version will **not process real money**; payments will be simulated.
4. The first version will not implement international trains, RAC, or a full quota system unless decided later.
5. Availability will be modelled at **segment level**, because that is the correct domain model.
6. The system will never knowingly double-sell a reserved seat/berth.
7. Times will be stored in Bangladesh local time with explicit dates; UTC+6, no DST.
8. Sources cited below are public and may be outdated; official portals are the real source of truth for production systems.

---

# Questions that need decisions before development

## A. Product scope

1. Is the first version **web only**, or web + mobile-responsive, or a mobile app?
2. Who are the users: passengers only, or also admin/staff?
3. Do we need a staff panel for creating/editing trains, cancelling trips, and checking tickets?
4. Is there a login/registration system, or can guests book with an email/phone lookup?
5. Do we support round trips, or only one-way journeys?
6. Do we support multiple passengers in one booking? Maximum how many?
7. Do we show a visual seat map, or auto-assign berths/seats?
8. Is waitlisting in v1? If yes, automatic promotion on cancellation?
9. Is RAC needed at all? (Recommendation: no for v1.)
10. Do we include check-in/QR scanning at the station?

## B. Domain rules

11. Which fictional stations and routes do we seed? How many stops per route?
12. Which classes do we support in v1? (Suggestion: AC_B, AC_S, SNIGHDA, S_CHAIR — four.)
13. Do all classes use assigned seats, or do we include one unreserved/count-based class?
14. How are seat/berth numbers structured per coach (2-berth/4-berth compartments, 2+2 vs 2+3 chairs)?
15. Do trains run daily, on weekday patterns, or both?
16. How far in advance can a passenger book in our app? (Suggestion: 30 days, configurable.)
17. Do we implement quotas in v1? If not, do we simply say "general availability"?
18. Are boarding points changeable before departure? Until when?
19. What happens to a seat after the passenger's journey starts — can it be resold for later segments? (Correct domain answer: yes; decide if we implement it.)
20. What identity document, if any, is required for a passenger? (For education: a fake "ID type + last 4 digits" is enough.)

## C. Fares and money

21. How are fares calculated: flat per class, distance-based, or a simple fare table per segment?
22. What currency and minor unit? (BDT, 2 decimal places, or integer taka.)
23. Are child concessions in v1? If yes, what age bands?
24. What is the service charge, if any?
25. What is the exact **refund schedule** for our fictional system? (Choose and document a simple tiered rule; do not copy unverified official policy.)
26. Is the service charge refundable? (Suggestion: no, matching public guides.)
27. What is the hold duration before payment expires? (Suggestion: 5–10 minutes.)
28. How do we handle a successful payment after hold expiry? (Suggestion: auto-refund and notify.)
29. Do we simulate failed payments and duplicate-payment retries as test scenarios?

## D. Technical choices

30. Which backend stack and language? (Common choices for this learning path: Node.js/Express or NestJS with PostgreSQL; or Django/DRF; or Spring Boot.)
31. Which frontend? (React/Next.js, plain HTML+JS, or a mobile framework.)
32. Which database? Relational is strongly recommended because of transactions and constraints (PostgreSQL/MySQL/SQLite for learning).
33. Do we use an ORM or raw SQL? (ORM is fine, but we must still understand transactions and locks.)
34. How do we model concurrency safely: conditional updates, row locks, or optimistic versioning?
35. Where do we store idempotency keys and hold expiry state?
36. Do we introduce Redis/cache in v1, or only later? (Suggestion: later; correctness first.)
37. How do we generate PNRs — sequential, random, or human-readable with a checksum?
38. How do we generate and verify QR codes?
39. How do we handle notifications: real email/SMS, or in-app "message center" only? (Suggestion: in-app for education.)
40. How do we test concurrency? (Suggestion: a script that fires two booking requests for the last seat simultaneously.)

## E. Quality and ethics

41. What personal data will we store, and how long will we keep it?
42. Will the demo clearly display "Fictional data — not Bangladesh Railway" in the UI?
43. What audit events must be logged (create, confirm, cancel, refund, staff override)?
44. What are the acceptance criteria for "no double booking"? (Hint: automated test with concurrent requests.)

---

# Recommended scope for the first version (historical suggestion — superseded)

**Do not implement this old suggestion.** It was written before the user confirmed the final scope. Use the “Final scope override” at the top of this document and `docs/02-requirements.md` instead.

**Old include list, kept only for research history:**
- Fictional stations, routes, trains, schedules, trips, coaches, and seats/berths.
- Search by origin/destination/date; availability by segment and class.
- Passenger details, hold, simulated payment, confirmation, PNR, ticket view.
- Segment-level cancellation with a simple refund rule and refund simulation.
- Booking list and basic admin trip management.
- Automated tests for overlap logic and concurrent booking of the last seat.

**Defer:**
- Quotas, waitlists/RAC, charting, check-in scanning, real payments, real SMS/email, international trains, mobile app, Redis, distributed queues.

---

# References (public sources consulted)

All accessed 28 November 2026. These are background reading, not official policy for this project.

1. Wikipedia — *Bangladesh Railway* — network, zones, stations, passenger classes, ticketing notes.
   https://en.wikipedia.org/wiki/Bangladesh_Railway
2. The Man in Seat 61 — *Train travel in Bangladesh* — class codes, illustrative timetables/fares, child fare notes, e-ticket portal mention.
   https://www.seat61.com/Bangladesh.htm
3. Bangladesh Railway E-Ticketing Service — existence of the official e-ticket portal.
   https://eticket.railway.gov.bd/
4. Wikipedia — *Train ticket* — ticket types, electronic ticketing, seat checks.
   https://en.wikipedia.org/wiki/Train_ticket
5. Wikipedia — *Reservation against Cancellation* — waitlist/RAC/chart concepts (Indian Railways).
   https://en.wikipedia.org/wiki/Reservation_against_Cancellation
6. Wikipedia — *Indian Railways* — general reservation, waitlist, and ticketing concepts.
   https://en.wikipedia.org/wiki/Indian_Railways
7. BD Train Info — *Bangladesh Railway Ticket Refund & Cancellation Rules (2026)* — **independent guide**, used only as an example of tiered refund policy.
   https://www.bdtraininfo.com/guides/refund-policy
8. SeeItFlow — *Ticket Booking System Design: Seat Holds, Concurrency & Scaling* — engineering patterns for holds, idempotency, expiry, and availability vs reservation.
   https://seeitflow.com/system-design/intermediate/ticketbooking/complete-design
9. GeeksforGeeks — *How to Design a Database for Railway Reservation System Like IRCTC* — common entity patterns for users, trains, routes, schedules, bookings, seats.
   https://www.geeksforgeeks.org/dbms/how-to-design-a-database-for-railway-reservation-system-like-irctc/

**Reminder:** Public sources change and sometimes conflict. Whenever this project needs a concrete number (refund %, booking window, fare, quota share), we will choose a documented fictional value and make it configurable rather than claiming it is official.
