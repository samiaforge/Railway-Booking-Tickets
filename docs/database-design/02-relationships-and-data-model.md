# Database Design 02 — Relationships and Data Model

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Approved database design |
| Scope | Documentation only. No schemas, models, seed scripts, or application code. |
| Source | Approved Stage 05 database design review and `01-collection-design.md` |

---

## 1. Relationship principles

1. **Reference shared or mutable entities.** Users, stations, routes, trains, schedules, and trips are referenced by ObjectId or string user ID. Routes remain an Admin-managed ordered station catalogue but are not a parent of trains or trips.
2. **Embed small ordered lists.** `routes.stops` is embedded because it is small and always read with the route.
3. **Snapshot business facts.** Fare is copied into trips and bookings, and endpoint strings plus station IDs are copied into trips; station IDs and names are copied into bookings so history does not change when catalogue records are edited.
4. **One seat document per trip seat.** This makes atomic seat-state updates possible without multi-document transactions.
5. **Separate transient and durable records.** Holds are temporary; bookings are durable; notification records are an idempotency log.
6. **No hard deletes for referenced records.** Use `trips.status: "inactive"` instead of deleting trips used by bookings.
7. **Better Auth owns identity collections.** App collections reference Better Auth user IDs as strings.

---

## 2. Relationship diagram

```mermaid
erDiagram
  user ||--o{ holds : "userId (string)"
  user ||--o{ bookings : "userId (string)"

  stations ||--o{ routes : "stops[].stationId"
  stations ||--o{ trips : "originStationId"
  stations ||--o{ trips : "destinationStationId"

  trains ||--o{ schedules : "trainId"
  trains ||--o{ trips : "trainId"
  schedules ||--o{ trips : "generates"

  trips ||--|{ tripSeats : "tripId — exactly 100"
  holds ||--o{ tripSeats : "holdId while held"
  holds ||--|| bookings : "holdId"
  bookings ||--o{ tripSeats : "bookingId while booked"

  stations ||--o{ bookings : "boardingStationId"
  stations ||--o{ bookings : "destinationStationId"

  bookings ||--|| payments : "bookingId"
  payments ||--o{ paymentNotifications : "tranId / validationId"
  bookings ||--o{ paymentNotifications : "bookingId"
  holds ||--o{ paymentNotifications : "holdId"
```

Routes are retained as an ordered station catalogue and are not directly linked to trains or trips.

---

## 3. Detailed relationships

### 3.1 User to holds and bookings

- `holds.userId` is the Better Auth user ID string of the buyer.
- `bookings.userId` is the same buyer ID.
- Passengers are **not** user references. `bookings.passengers[]` stores one passenger assignment per selected seat (name, age, gender, optional ID type/last4) and may represent people different from the buyer.
- Booking contact details (`contactEmail`, `contactPhone`) are stored at booking level.
- Passenger history is queried by `bookings.userId`.

Rules:

- A user may have many bookings.
- A user may have many holds, though normally only active holds matter.
- A booking belongs to exactly one hold, referenced by `bookings.holdId`.
- The hold and booking are created together during hold creation.

### 3.2 Stations, routes, trains, schedules, trips

- `routes.stops[].stationId` references `stations._id`.
- `schedules.trainId` references `trains._id`.
- `trips.trainId` references `trains._id`.
- `trips.originStationId` and `trips.destinationStationId` reference `stations._id`.
- `trips.origin` and `trips.destination` are readable snapshots copied from the train.
- Trains and trips do not store a route reference.

A train has many schedules; a schedule generates many dated trips. A trip is the bookable entity. Editing train name or fare does not rewrite old trips. Trip generation resolves the train endpoint information to station IDs and copies the endpoint strings, station IDs, and fare object onto the trip. Route order remains an Admin catalogue validation rule for ordered journey paths.

Public search uses:

- `trips.originStationId`,
- `trips.destinationStationId`,
- `trips.journeyDate`,
- `trips.status`.

The journey date is a string in Asia/Dhaka. Departure and arrival are UTC Dates.

### 3.3 Trip to seats

- `tripSeats.tripId` references `trips._id`.
- Each trip has exactly 100 seat documents.
- `tripSeats.seatNumber` is unique within the trip through `{ tripId: 1, seatNumber: 1 }`.
- A seat is identified by `tripId + seatNumber`, not by a global seat number.

Ownership:

| Seat state | Owner field | Meaning |
| --- | --- | --- |
| `available` | none | Can be held |
| `held` | `holdId` | Temporarily reserved |
| `booked` | `bookingId` | Permanently assigned |

When a seat becomes booked, `holdId` is cleared and `bookingId` is set.

### 3.4 Holds to bookings

- `holds.bookingId` points to the linked pending booking.
- `bookings.holdId` points back to the source hold and is unique.
- The hold owns seats only while those seats are `held`.
- After confirmation, the booking owns those seats through `bookingId`.

### 3.5 Bookings to stations and fares

- `bookings.boardingStationId` and `destinationStationId` reference stations and must equal `trips.originStationId` and `trips.destinationStationId`.
- `boardingStationName` and `destinationStationName` are snapshots from those referenced stations.
- `bookings.fare` is the `{ amountMinor, currency }` snapshot copied from `trips.fare`.
- `bookings.totalFareMinor` equals `fare.amountMinor × seatNumbers.length` in integer poisha.
- `payments.amountMinor` must equal `bookings.totalFareMinor`.

### 3.6 Bookings to payments and notifications

- `payments.bookingId` is unique: one payment document per booking.
- `payments.tranId` is unique and used for SSLCommerz correlation.
- `payments.validationId` is unique once a string `val_id` is stored.
- `paymentNotifications.validationId` is unique and is the idempotency key.
- `paymentNotifications.bookingId` and `holdId` support reconciliation.
- `paymentNotifications.tranId` is indexed for lookup.

---

## 4. Embed versus reference decisions

| Data | Decision | Reason |
| --- | --- | --- |
| Route stops | Embedded in `routes.stops` | Small ordered list always read with route |
| Seat numbers in hold/booking | Embedded array | Short sorted list chosen by passenger |
| Passenger assignments in booking | Embedded array of objects | Small list (one per selected seat), always read with booking |
| Fare snapshot on trip/booking | Embedded document `{ amountMinor, currency }` | Protects history from later fare edits |
| Station endpoints on trip | ObjectId references plus readable strings | Supports endpoint-based search and stable display |
| Station name snapshot on booking | Embedded scalar | Stable ticket display |
| Users/stations/trains/trips | Referenced | Shared and mutable |
| Seats | Separate documents | Independent atomic state changes |
| Holds, bookings, payments, notifications | Separate collections | Different lifetimes and idempotency needs |

---

## 5. Booking data flow

```text
Public search
  → public seat availability (lazy expiry runs first)
  → passenger selects available seats
  → login check
  → hold creation
  → passenger details saved (one passenger per selected seat)
  → pending booking created
  → SSLCommerz checkout session created
  → backend IPN received
  → Order Validation API call
  → claim notification with token and lease
  → lazy expiry / confirmation protection
  → seats become booked
  → booking confirmed
  → payment succeeded
  → best-effort confirmation email with bounded retries
  → post-booking cleanup
  → notification finalized
  → browser return reads authoritative status
```

### Important trust rules

- The browser never sends seat status; it sends only selected seat numbers.
- The browser never sends payment success.
- Success, fail, and cancel return URLs only redirect.
- Only validated backend IPN plus Order Validation API can confirm a booking.
- Client-provided amounts are never accepted.
- Fare and payment amounts come from stored snapshots.

---

## 6. Collection lifecycle summary

| Event | Collections affected |
| --- | --- |
| Registration | Better Auth `user`, `account`, optionally `verification` |
| Role change | Better Auth `user` |
| Route/train/schedule setup | `stations`, `routes`, `trains`, `schedules` |
| Trip generation | `trips`, `tripSeats` |
| Hold creation | `holds`, `bookings`, `tripSeats` |
| Checkout start | `bookings`, `payments` |
| Validated IPN | `paymentNotifications`, `holds`, `tripSeats`, `bookings`, `payments` |
| Duplicate IPN | `paymentNotifications` only |
| Failed/cancelled IPN | `tripSeats`, `holds`, `bookings`, `payments` |
| Lazy expiry | `holds`, `bookings`, `tripSeats` |
| Email result | `bookings` |
| Late validated success | `payments`, `bookings`, `paymentNotifications` |

---

## 7. Referential-integrity rules

MongoDB does not enforce foreign keys. The application must:

- validate referenced IDs exist before writing,
- never hard-delete referenced catalogue/trip records,
- use `trips.status: "inactive"` to hide trips,
- validate route stop order through embedded route `order`,
- validate trip station references exist and match the resolved train endpoints,
- validate booking station IDs against trip endpoint station IDs,
- validate seat numbers are between 1 and 100,
- validate payment amount against `bookings.totalFareMinor`,
- validate IPN through Order Validation API before any confirmation write.

---

## 8. Deferred items

- P-03 unique trip-generation guard remains deferred.
- P-05 `payments.status` index remains deferred.
- No TTL index or `cleanupAfter` field is present.
- No Stripe collection or field exists.
