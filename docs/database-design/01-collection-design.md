# Database Design 01 — Collection Design

| Field | Value |
| --- | --- |
| Version | 1.0 |
| Date | 29 November 2026 |
| Status | Approved database design |
| Source | Approved Stage 05 database design review |
| Scope | Documentation only. No schemas, models, seed scripts, or application code. |
| Database | MongoDB Atlas M0, one database |
| Payment | SSLCommerz sandbox only |
| Currency | BDT integer minor units (poisha) internally; two-decimal BDT string at gateway boundary |
| Time | UTC storage; `Asia/Dhaka` display |

---

## 1. Design rules

1. **MongoDB only.** No second database.
2. **No multi-document transactions.** Atlas M0 is the agreed tier.
3. **Better Auth owns five collections.** Custom code must not hand-write them.
4. **Exactly 100 seats per trip.** Capacity is fixed and not editable.
5. **No seat classes.** No class, quota, RAC, or waitlist fields exist.
6. **Fixed fare per train.** `trains.fare.amountMinor` is the per-seat fare snapshot; trips and bookings copy it as `fare.amountMinor`, and totals use `totalFareMinor` in integer poisha.
7. **No TTL index.** Hold expiry is application-controlled through `expiresAt`.
8. **No card data.** SSLCommerz hosts the payment form.
9. **No cancellation or refund collections.** Late validated success is recorded as an exception only.
10. **Backend is the only source of truth for payment success.** Browser redirects never confirm bookings.

---

## 2. Collection list

| Collection | Owner | Purpose |
| --- | --- | --- |
| `user` | Better Auth | Registered accounts and role |
| `session` | Better Auth | Login sessions |
| `account` | Better Auth | Credential accounts |
| `verification` | Better Auth | Verification tokens |
| `jwks` | Better Auth JWT plugin | Public keys for JWT verification |
| `stations` | App | Fictional stations |
| `routes` | App | Admin-managed ordered station lists |
| `trains` | App | Train identity and fixed per-seat fare |
| `schedules` | App | Weekday rules and planned times |
| `trips` | App | Dated bookable journeys with station endpoints and fare snapshot |
| `tripSeats` | App | Exactly 100 seats per trip |
| `holds` | App | Temporary 10-minute reservations and confirmation protection |
| `bookings` | App | Pending, confirming, or confirmed bookings |
| `payments` | App | SSLCommerz payment state |
| `paymentNotifications` | App | Validated IPN claims and idempotency log |

---

## 3. Better Auth-owned collections

### 3.1 `user`

Purpose: registered accounts and role. The app reads identity and role through Better Auth APIs only.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Better Auth user ID. App references use its string form. |
| `name` | String | Yes | Display name. |
| `email` | String | Yes | Unique login email. |
| `role` | String | Yes | `passenger`, `operator`, or `admin`; managed by Better Auth admin plugin. |
| `createdAt` | Date | Yes | Better Auth timestamp. |
| `updatedAt` | Date | Yes | Better Auth timestamp. |

Example, illustrative subset:

```text
{
  _id: ObjectId("671a00000000000000000001"),
  name: "Demo Passenger",
  email: "passenger@example.test",
  role: "passenger",
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- Public registration always creates `role: "passenger"`.
- Only Better Auth admin endpoints may change `role`.
- No custom password hash field is read or written by app code.

### 3.2 `session`

Purpose: login sessions. Created and indexed by Better Auth.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Session ID. |
| `userId` | String | Yes | Better Auth user ID. |
| `token` | String | Yes | Session token. |
| `expiresAt` | Date | Yes | Session expiry. |
| `createdAt` | Date | Yes | Created time. |
| `updatedAt` | Date | Yes | Updated time. |

Example:

```text
{
  _id: ObjectId("671a000000000000000000a1"),
  userId: "671a00000000000000000001",
  token: "session-token-value",
  expiresAt: ISODate("2026-12-06T08:00:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 3.3 `account`

Purpose: credential accounts. Managed by Better Auth.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Account ID. |
| `userId` | String | Yes | Better Auth user ID. |
| `providerId` | String | Yes | Usually `credential` in MVP. |
| `accountId` | String | Yes | Provider account identifier. |
| Password fields | String | As managed | Stored only by Better Auth; app never reads or writes them. |

Example, illustrative subset:

```text
{
  _id: ObjectId("671a000000000000000000a2"),
  userId: "671a00000000000000000001",
  providerId: "credential",
  accountId: "671a00000000000000000001"
}
```

### 3.4 `verification`

Purpose: verification tokens. Managed by Better Auth.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Verification ID. |
| `identifier` | String | Yes | Usually email. |
| `value` | String | Yes | Token value. |
| `expiresAt` | Date | Yes | Expiry. |
| `createdAt` | Date | Yes | Created time. |

Example:

```text
{
  _id: ObjectId("671a000000000000000000a3"),
  identifier: "passenger@example.test",
  value: "verification-token-value",
  expiresAt: ISODate("2026-11-29T09:00:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

### 3.5 `jwks`

Purpose: JWT public keys used by the API to verify Better Auth JWTs.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Key ID. |
| `publicKey` | String | Yes | Public key. |
| `privateKey` | String | Yes | Private key managed by Better Auth JWT plugin. |
| `createdAt` | Date | Yes | Created time. |

Example:

```text
{
  _id: ObjectId("671a000000000000000000a4"),
  publicKey: "public-key-value",
  privateKey: "private-key-value",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

---

## 4. App-owned catalogue collections

### 4.1 `stations`

Purpose: fictional stations used by routes, search, and bookings.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Station ID. |
| `code` | String | Yes | Unique uppercase code. |
| `name` | String | Yes | Fictional station name. |
| `city` | String | Yes | Fictional or real-inspired city label. |
| `createdAt` | Date | Yes | Server timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000010"),
  code: "DKA",
  name: "Dhaka Central (Fictional)",
  city: "Dhaka",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- `code` must be unique.
- All data is fictional and not affiliated with Bangladesh Railway.

### 4.2 `routes`

Purpose: ordered station lists that define a path.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Route ID. |
| `name` | String | Yes | Unique human-readable route name. |
| `stops` | Array | Yes | Ordered embedded objects `{ stationId, order }`. |
| `stops[].stationId` | ObjectId | Yes | Reference to `stations._id`. |
| `stops[].order` | Number | Yes | Starts at 1 and has no gaps. |
| `createdBy` | String | Yes | Admin user ID. |
| `createdAt` | Date | Yes | Server timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000020"),
  name: "Dhaka–Chittagong Demo Line",
  stops: [
    { stationId: ObjectId("671a00000000000000000010"), order: 1 },
    { stationId: ObjectId("671a00000000000000000011"), order: 2 }
  ],
  createdBy: "671a00000000000000000003",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- At least two distinct stations.
- `order` is sequential from 1.
- Routes remain an Admin-managed ordered station catalogue used to validate ordered journey paths.
- Public search filters trips directly on stored station endpoints; it does not traverse a route reference on trains or trips.

### 4.3 `trains`

Purpose: train identity and fixed per-seat fare.

| Field | BSON type | Required | Description and validation rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Train ID generated by MongoDB. Serialized as a hex string in API responses. Never accepted from client input. |
| `name` | String | Yes | Fictional train name. Must be a non-empty string. |
| `number` | String | Yes | Unique fictional train number. Must be a non-empty string. Enforced by the unique index `{ number: 1 }`. |
| `origin` | String | Yes | Fictional origin stored directly on the train. Must be a non-empty string. It is not an ObjectId reference to `stations`. |
| `destination` | String | Yes | Fictional destination stored directly on the train. Must be a non-empty string. It is not an ObjectId reference to `stations`. |
| `departureTime` | String | Yes | Local departure time in `HH:mm` format, 24-hour clock, interpreted in `Asia/Dhaka`. |
| `arrivalTime` | String | Yes | Local arrival time in `HH:mm` format, 24-hour clock, interpreted in `Asia/Dhaka`. |
| `timezone` | String | Yes | Fixed value `Asia/Dhaka`. No other value is valid. |
| `fare` | Embedded document | Yes | Fixed fare object for the train. Contains exactly `amountMinor` and `currency`; no other fields. |
| `fare.amountMinor` | Number (integer) | Yes | Positive integer amount in the smallest BDT unit (poisha). Must be greater than `0`. |
| `fare.currency` | String | Yes | Fixed value `BDT`. No other value is valid. |
| `capacity` | Number (integer) | Yes | Fixed value `100`. Not editable. Matches the project rule of exactly 100 seats per trip. |
| `createdAt` | Date | Yes | Server-set creation timestamp in UTC. Never accepted from client input. |
| `updatedAt` | Date | Yes | Server-set last-update timestamp in UTC. Never accepted from client input. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000030"),
  name: "Suborno Demo Express",
  number: "701",
  origin: "Dhaka",
  destination: "Chittagong",
  departureTime: "16:30",
  arrivalTime: "21:10",
  timezone: "Asia/Dhaka",
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  capacity: 100,
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- Fare is fixed per train and never varies by route, distance, date, or passenger type.
- `fare.amountMinor` is stored in poisha; `62000` represents 620 BDT.
- Changing `fare.amountMinor` affects only trips generated afterwards; existing trips retain their own fare snapshot.
- `number` is unique. The unique index `{ number: 1 }` is preserved and is recorded in `docs/database-design/03-indexes-and-constraints.md`.
- `capacity` is fixed at `100` and cannot be edited.
- The obsolete fields `routeId`, `fareBdt`, `description`, and `confirmedCount` are not part of this collection.
- No new index is defined in this section; the authoritative index list remains in `03-indexes-and-constraints.md`.

#### TypeScript interface versus MongoDB storage

The application-facing interface is a serialized/API shape, not the MongoDB document shape:

```ts
export interface Train {
  _id: string;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  createdAt: string;
  updatedAt: string;
}
```

- MongoDB stores `_id` as an `ObjectId`, `createdAt` and `updatedAt` as BSON `Date` values, and `fare` as an embedded document.
- The interface stores `_id`, `createdAt`, and `updatedAt` as strings because they are JSON-safe API values.
- When reading from MongoDB, the backend converts `_id` with `ObjectId.toString()` and each `Date` with `toISOString()` before returning the API response. The `fare` object is returned unchanged as a nested object.
- When handling API input, the backend validates and converts any accepted string representations. `_id`, `createdAt`, `updatedAt`, and `capacity` are server-controlled and are not accepted from clients.
- API responses therefore match the interface above, while the stored MongoDB document uses the BSON representations shown in the example.

### 4.4 `schedules`

Purpose: recurring weekday rules used to generate dated trips.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Schedule ID. |
| `trainId` | ObjectId | Yes | Reference to `trains._id`. |
| `daysOfWeek` | Array of Number | Yes | Values 0–6; 0 is Sunday. |
| `departureTime` | String | Yes | `HH:mm` in Asia/Dhaka. |
| `arrivalTime` | String | Yes | `HH:mm` in Asia/Dhaka. |
| `arrivalDayOffset` | Number | Yes | 0 or 1. |
| `active` | Boolean | Yes | Whether trips may be generated. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000040"),
  trainId: ObjectId("671a00000000000000000030"),
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  departureTime: "16:30",
  arrivalTime: "21:10",
  arrivalDayOffset: 0,
  active: true
}
```

Validation rules:

- Weekday numbers must be 0–6.
- `arrivalDayOffset` must be 0 or 1.
- Times are display times in Asia/Dhaka; stored trips use UTC Date values.

### 4.5 `trips`

Purpose: dated, bookable journeys. A trip owns the seat inventory and stores its own endpoint and fare snapshots.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Trip ID. |
| `trainId` | ObjectId | Yes | Reference to `trains._id`. |
| `origin` | String | Yes | Readable origin snapshot copied from `trains.origin` at generation. |
| `destination` | String | Yes | Readable destination snapshot copied from `trains.destination` at generation. |
| `originStationId` | ObjectId | Yes | Reference to `stations._id` for the origin. |
| `destinationStationId` | ObjectId | Yes | Reference to `stations._id` for the destination. |
| `journeyDate` | String | Yes | `YYYY-MM-DD` in Asia/Dhaka. |
| `departureAt` | Date | Yes | Absolute UTC date-time. |
| `arrivalAt` | Date | Yes | Absolute UTC date-time, including next day if needed. |
| `fare` | Embedded document | Yes | `{ amountMinor, currency }` copied from `trains.fare` at generation. |
| `status` | String | Yes | `scheduled` or `inactive`. |
| `createdAt` | Date | Yes | Server timestamp. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000050"),
  trainId: ObjectId("671a00000000000000000030"),
  origin: "Dhaka",
  destination: "Chittagong",
  originStationId: ObjectId("671a00000000000000000010"),
  destinationStationId: ObjectId("671a00000000000000000011"),
  journeyDate: "2026-12-05",
  departureAt: ISODate("2026-12-05T10:30:00Z"),
  arrivalAt: ISODate("2026-12-05T15:10:00Z"),
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  status: "scheduled",
  createdAt: ISODate("2026-11-29T08:00:00Z")
}
```

Validation rules:

- `routeId`, `fareBdt`, and `confirmedCount` do not exist on trips.
- `trainId` must reference an existing train.
- `origin` and `destination` are copied from the train and are never accepted from client input.
- `originStationId` and `destinationStationId` must reference existing, distinct stations. Trip generation resolves these IDs from the train endpoint information; generation fails if an endpoint is missing or ambiguous. These IDs are server-controlled and are not accepted from client input.
- If route validation is used for the endpoint pair, `originStationId` must appear before `destinationStationId` in that route's ordered stops.
- `fare.amountMinor` is a positive integer in poisha, `fare.currency` is `BDT`, and the whole `fare` object is snapshotted and not rewritten by later train edits.
- Trip generation creates exactly 100 `tripSeats` documents.
- `inactive` only hides a trip from new sales.

**Deferred:** P-03, the unique trip-generation guard on `{ trainId, journeyDate, departureAt }`, is deferred until scheduling rules are confirmed. It is not part of this design.

---

## 5. App-owned inventory collections

### 5.1 `tripSeats`

Purpose: one document per seat for each trip. This is the authoritative seat-state collection.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Seat document ID. |
| `tripId` | ObjectId | Yes | Reference to `trips._id`. |
| `seatNumber` | Number | Yes | Integer 1–100. |
| `status` | String | Yes | `available`, `held`, or `booked`. |
| `holdId` | ObjectId or null | Yes | Owner only while `held`; null otherwise. |
| `bookingId` | ObjectId or null | Yes | Owner only while `booked`; null otherwise. |
| `holdExpiresAt` | Date or null | Yes | Copied expiry while held; null otherwise. |
| `updatedAt` | Date | Yes | Last state-change time. |

Example, held:

```text
{
  _id: ObjectId("671a0000000000000000010c"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 12,
  status: "held",
  holdId: ObjectId("671a00000000000000000060"),
  bookingId: null,
  holdExpiresAt: ISODate("2026-11-29T08:10:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z")
}
```

Example, booked:

```text
{
  _id: ObjectId("671a0000000000000000010d"),
  tripId: ObjectId("671a00000000000000000050"),
  seatNumber: 13,
  status: "booked",
  holdId: null,
  bookingId: ObjectId("671a00000000000000000070"),
  holdExpiresAt: null,
  updatedAt: ISODate("2026-11-29T08:01:30Z")
}
```

Validation rules and ownership:

- Exactly 100 documents per trip; seat numbers 1–100; no duplicates.
- Held seats are owned by `holdId`.
- Booked seats are owned by `bookingId`; `holdId` is cleared when booked.
- Legal transitions: `available → held`, `held → available`, `held → booked`, `booked → available` only through approved rollback/expiry.
- No seat-level confirmation token exists; seat writes are safe through current-state filters.

### 5.2 `holds`

Purpose: temporary 10-minute reservations and confirmation protection.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | This is the `holdId`. |
| `userId` | String | Yes | Buyer user ID from Better Auth. |
| `tripId` | ObjectId | Yes | Reference to `trips._id`. |
| `seatNumbers` | Array of Number | Yes | Selected seat numbers. |
| `bookingId` | ObjectId | Yes | Linked pending booking. |
| `status` | String | Yes | `active`, `confirmed`, `expired`, or `released`. |
| `expiresAt` | Date | Yes | Server-created time plus exactly 10 minutes. |
| `createdAt` | Date | Yes | Server timestamp. |
| `confirmationStartedAt` | Date or null | Yes | Set when confirmed payment processing starts. |
| `confirmationClaimToken` | ObjectId or null | Yes | Current confirmation owner token. |
| `confirmationLeaseExpiresAt` | Date or null | Yes | Confirmation lease expiry. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000060"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  seatNumbers: [12, 13],
  bookingId: ObjectId("671a00000000000000000070"),
  status: "active",
  expiresAt: ISODate("2026-11-29T08:10:00Z"),
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  confirmationStartedAt: null,
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null
}
```

Validation rules:

- Expiry is application-controlled through `expiresAt`.
- No TTL index and no `cleanupAfter` field exist.
- Lazy expiry runs on availability, hold creation, checkout creation, and IPN processing.
- Confirmation protection is valid only while `confirmationLeaseExpiresAt > now`.

---

## 6. App-owned transaction collections

### 6.1 `bookings`

Purpose: pending or confirmed bookings with passenger assignments, journey, fare, status, email, and confirmation ownership fields.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Booking ID. |
| `userId` | String | Yes | Buyer/account owner. |
| `tripId` | ObjectId | Yes | Booked trip. |
| `holdId` | ObjectId | Yes | Unique source hold. |
| `bookingReference` | String or null | Yes | Unique once assigned; null until confirmed. |
| `contactEmail` | String | Yes | Booking contact / confirmation email target. |
| `contactPhone` | String | Yes | Booking contact number. |
| `passengers` | Array | Yes | One passenger assignment per selected seat. |
| `passengers[].seatNumber` | Number | Yes | Seat number assigned to this passenger; must match one value in `seatNumbers`. |
| `passengers[].name` | String | Yes | Passenger full name (trimmed, non-empty). |
| `passengers[].age` | Number (integer) | Yes | Passenger age (1-120). |
| `passengers[].gender` | String | Yes | `female`, `male`, or `other`. |
| `passengers[].idType` | String or null | Yes | Optional ID type: `nid`, `birth_registration`, or `null`. |
| `passengers[].idLast4` | String or null | Yes | Optional last four digits only; `null` when not provided. |
| `boardingStationId` | ObjectId | Yes | Origin station. |
| `destinationStationId` | ObjectId | Yes | Destination station. |
| `boardingStationName` | String | Yes | Snapshot of boarding station name. |
| `destinationStationName` | String | Yes | Snapshot of destination station name. |
| `seatNumbers` | Array of Number | Yes | Selected seats (sorted, unique). |
| `fare` | Embedded document | Yes | `{ amountMinor, currency }` copied from `trips.fare` at hold creation. |
| `fare.amountMinor` | Number (integer) | Yes | Positive integer per-seat fare in poisha. |
| `fare.currency` | String | Yes | Fixed value `BDT`. |
| `totalFareMinor` | Number (integer) | Yes | `fare.amountMinor × seatNumbers.length`. |
| `totalPaidMinor` | Number (integer) or null | Yes | Validated amount paid in poisha; null until success. |
| `bookingStatus` | String | Yes | `pending_payment`, `confirming`, `confirmed`, `failed`, `cancelled`, `expired`. |
| `paymentStatus` | String | Yes | `pending`, `succeeded`, `failed`, `cancelled`, `expired`, `succeeded_unfulfilled`. |
| `emailStatus` | String | Yes | `not_sent`, `sending`, `sent`, `failed`. |
| `exceptionFlag` | Boolean | Yes | True for validated success reconciled after terminalization, including hold expiry or prior failure/cancel cleanup. |
| `checkedOutAt` | Date or null | Yes | When checkout session was created. |
| `confirmedAt` | Date or null | Yes | Set by validated confirmation. |
| `createdAt` | Date | Yes | Server timestamp. |
| `updatedAt` | Date | Yes | Last state-change time. |
| `confirmationPhase` | String | Yes | `idle`, `confirming`, `post_booking`, `completed`. |
| `confirmationClaimToken` | ObjectId or null | Yes | Current confirmation owner token. |
| `confirmationStartedAt` | Date or null | Yes | When confirmation processing started. |
| `confirmationLeaseExpiresAt` | Date or null | Yes | Confirmation lease expiry. |
| `confirmationAttempts` | Number | Yes | Confirmation attempt counter. |
| `confirmationCompletedAt` | Date or null | Yes | When post-booking side effects completed. |
| `emailClaimToken` | ObjectId or null | Yes | Current email owner token. |
| `emailClaimedAt` | Date or null | Yes | Email claim start time. |
| `emailLeaseExpiresAt` | Date or null | Yes | Email lease expiry. |
| `emailAttemptCount` | Number | Yes | Bounded email retry counter. |
| `emailProviderMessageId` | String or null | Yes | Provider message ID if available. |
| `emailSentAt` | Date or null | Yes | When `sent` was recorded. |
| `emailLastError` | String or null | Yes | Last email error. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000070"),
  userId: "671a00000000000000000001",
  tripId: ObjectId("671a00000000000000000050"),
  holdId: ObjectId("671a00000000000000000060"),
  bookingReference: null,
  contactEmail: "jahanara@example.test",
  contactPhone: "+8801700000000",
  passengers: [
    {
      seatNumber: 12,
      name: "Jahanara Begum",
      age: 34,
      gender: "female",
      idType: "nid",
      idLast4: "1234"
    },
    {
      seatNumber: 13,
      name: "Rahim Uddin",
      age: 40,
      gender: "male",
      idType: null,
      idLast4: null
    }
  ],
  boardingStationId: ObjectId("671a00000000000000000010"),
  destinationStationId: ObjectId("671a00000000000000000011"),
  boardingStationName: "Dhaka Central (Fictional)",
  destinationStationName: "Chittagong Demo (Fictional)",
  seatNumbers: [12, 13],
  fare: {
    amountMinor: 62000,
    currency: "BDT"
  },
  totalFareMinor: 124000,
  totalPaidMinor: null,
  bookingStatus: "pending_payment",
  paymentStatus: "pending",
  emailStatus: "not_sent",
  exceptionFlag: false,
  checkedOutAt: null,
  confirmedAt: null,
  createdAt: ISODate("2026-11-29T08:00:00Z"),
  updatedAt: ISODate("2026-11-29T08:00:00Z"),
  confirmationPhase: "idle",
  confirmationClaimToken: null,
  confirmationStartedAt: null,
  confirmationLeaseExpiresAt: null,
  confirmationAttempts: 0,
  confirmationCompletedAt: null,
  emailClaimToken: null,
  emailClaimedAt: null,
  emailLeaseExpiresAt: null,
  emailAttemptCount: 0,
  emailProviderMessageId: null,
  emailSentAt: null,
  emailLastError: null
}
```

Validation rules:

- One booking has one passenger per selected seat; each selected seat is assigned to exactly one passenger.
- `passengers[].seatNumber` values must match `seatNumbers` exactly (same values, no duplicates, no extras); `seatNumbers` remains the sorted canonical seat list.
- `passengers[].name` is required and trimmed.
- `passengers[].age` is a required integer in the range 1-120.
- `passengers[].gender` is `female`, `male`, or `other`.
- `passengers[].idType` is optional (`nid` or `birth_registration`) and `passengers[].idLast4` is optional last four digits only; no full ID number is stored.
- Buyer and passengers may differ; contact email/phone are stored at booking level.
- One selected seat list belongs to one hold.
- `boardingStationId` must equal `trips.originStationId` and `destinationStationId` must equal `trips.destinationStationId`; the name snapshots come from those referenced stations.
- No cancellation, amendment, or refund fields exist.
- `fare` is copied from `trips.fare` and is never accepted from client input.
- `fare.currency` is `BDT` and `totalFareMinor` must equal `fare.amountMinor × seatNumbers.length` using integer arithmetic.
- Booking confirmation requires validated SSLCommerz IPN and an active protected hold.

### 6.2 `payments`

Purpose: SSLCommerz session and payment state.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Payment ID. |
| `bookingId` | ObjectId | Yes | Unique reference to booking. |
| `provider` | String | Yes | Always `sslcommerz`. |
| `environment` | String | Yes | Always `sandbox`. |
| `tranId` | String | Yes | Unique gateway transaction ID. |
| `sessionKey` | String or null | Yes | SSLCommerz session key from initiation. |
| `validationId` | String or null | Yes | SSLCommerz `val_id` after validation. |
| `bankTranId` | String or null | Yes | Bank transaction ID for logs. |
| `amountMinor` | Number (integer) | Yes | Amount in poisha; must equal `bookings.totalFareMinor`. |
| `currency` | String | Yes | Always `BDT`. |
| `status` | String | Yes | `pending`, `succeeded`, `failed`, `cancelled`, `expired`, `succeeded_unfulfilled`. |
| `confirmationClaimToken` | ObjectId or null | Yes | Current confirmation owner token. |
| `confirmationLeaseExpiresAt` | Date or null | Yes | Lease for payment ownership. |
| `createdAt` | Date | Yes | Server timestamp. |
| `updatedAt` | Date | Yes | Last update. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000080"),
  bookingId: ObjectId("671a00000000000000000070"),
  provider: "sslcommerz",
  environment: "sandbox",
  tranId: "RAIL-20261129-ABC123",
  sessionKey: "sessionkey-from-sslcommerz",
  validationId: null,
  bankTranId: null,
  amountMinor: 124000,
  currency: "BDT",
  status: "pending",
  confirmationClaimToken: null,
  confirmationLeaseExpiresAt: null,
  createdAt: ISODate("2026-11-29T08:00:10Z"),
  updatedAt: ISODate("2026-11-29T08:00:10Z")
}
```

Validation rules:

- No card number, CVC, or bank-detail fields exist.
- `amountMinor` must equal `bookings.totalFareMinor`.
- The gateway receives a two-decimal BDT string derived from `amountMinor` by exact integer conversion; for example, `124000` poisha becomes `"1240.00"`.
- Client-supplied amounts are never accepted.
- A succeeded payment is never reverted to pending.
- A terminal `failed`, `cancelled`, or `expired` payment may move one way to `succeeded_unfulfilled` when a later validated success is reconciled after terminalization, including after hold expiry or prior failure/cancel terminalization.
- Ownership transfer for an already-succeeded payment requires revalidation and matching `validationId`, `amountMinor`, and `currency`.

**Deferred:** P-05, the `payments.status` index, is deferred.

### 6.3 `paymentNotifications`

Purpose: validated IPN claims and idempotency log. Not a queue.

| Field | BSON type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Notification record ID. |
| `validationId` | String | Yes | Unique SSLCommerz `val_id`. |
| `tranId` | String | Yes | Gateway transaction ID. |
| `bookingId` | ObjectId | Yes | Linked booking for reconciliation. |
| `holdId` | ObjectId | Yes | Linked hold for reconciliation. |
| `rawStatus` | String | Yes | Gateway-reported status such as `VALIDATED`. |
| `status` | String | Yes | `processing`, `processed`, `ignored_late_success`. |
| `amountMinor` | Number (integer) | Yes | Validated amount in poisha; must match the payment and booking total. |
| `claimToken` | ObjectId | Yes | Current processing owner token. |
| `claimedAt` | Date | Yes | Current claim start time. |
| `leaseExpiresAt` | Date | Yes | Processing lease expiry. |
| `attempts` | Number | Yes | Processing attempt counter. |
| `lastError` | String or null | Yes | Last processing error. |
| `completedAt` | Date or null | Yes | Finalization time. |
| `receivedAt` | Date | Yes | Server receive time. |

Example:

```text
{
  _id: ObjectId("671a00000000000000000090"),
  validationId: "val_abc123",
  tranId: "RAIL-20261129-ABC123",
  bookingId: ObjectId("671a00000000000000000070"),
  holdId: ObjectId("671a00000000000000000060"),
  rawStatus: "VALIDATED",
  status: "processing",
  amountMinor: 124000,
  claimToken: ObjectId("671a00000000000000000091"),
  claimedAt: ISODate("2026-11-29T08:01:20Z"),
  leaseExpiresAt: ISODate("2026-11-29T08:06:20Z"),
  attempts: 1,
  lastError: null,
  completedAt: null,
  receivedAt: ISODate("2026-11-29T08:01:20Z")
}
```

Validation rules:

- Insert only after Order Validation API confirms `VALID` or `VALIDATED`.
- Duplicate `validationId` means already handled; return `200` without repeated work.
- Normal mutations require active lease: `leaseExpiresAt > now`.
- Reclaim is allowed only for expired claim with matching old token.

---

## 7. Fields deliberately absent

The following do not exist in this design:

- TTL index or `cleanupAfter`.
- Seat confirmation token or seat confirmation lease.
- Stripe session ID, PaymentIntent ID, event ID, or Stripe signature secret.
- Card number, CVC, bank details, or full ID number.
- Cancellation, refund, waitlist, RAC, quota, or seat-class fields.
- Editable capacity field; fixed `trains.capacity: 100` only.
- `trains.routeId`, `trains.fareBdt`, `trains.description`, and `trains.confirmedCount`.
- `trips.routeId`, `trips.fareBdt`, and `trips.confirmedCount`.
- `fareBdt`, `totalFareBdt`, `totalPaidBdt`, and `amountBdt`; all amounts use integer minor units.
- `emailAttempts` array; email retries use bounded scalar counters only.

---

## 8. Consistency note

This document uses the final approved decision that seat safety is based on current seat state plus `holdId`/`bookingId`, while claim tokens and leases govern booking, hold protection, payment, email, and notification side effects. It also uses the approved decisions that trips store station endpoints instead of `routeId`, confirmed counts are derived from `tripSeats`, and all monetary values are BDT integer minor units.
