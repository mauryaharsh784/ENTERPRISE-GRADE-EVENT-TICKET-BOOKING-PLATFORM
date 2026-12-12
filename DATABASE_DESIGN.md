# Eventify — Database Design (`DATABASE_DESIGN.md`)

## 1. Database Engine & Consistency Strategy

- **Database**: MongoDB (Persistent Storage, v8.2+ compatible) via Mongoose ODM.
- **Transactions**: Designed for MongoDB Replica Set (`rs0`) multi-document ACID transactions (`mongoose.startSession()`), with a transaction utility (`utils/transaction.js`) that runs inside `session.withTransaction()` when connected to a replica set and falls back cleanly with atomic single-document operations and compensating rollbacks on standalone instances.
- **No In-Memory Primary DB**: Both application runtime and automated integration tests connect to a persistent MongoDB database (with an isolated dedicated test database `eventify_test`).

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ OrganizerApplication : "submits"
    User ||--o{ Event : "organizes"
    User ||--o{ Booking : "places"
    User ||--o{ Notification : "receives"
    User ||--o{ Wishlist : "saves"
    User ||--o{ Review : "writes"
    User ||--o{ AuditLog : "triggers"

    Category ||--o{ Event : "categorizes"
    Event ||--o{ Booking : "has"
    Event ||--o{ Ticket : "admits"
    Event ||--o{ Review : "receives"
    Event ||--o{ Wishlist : "featured_in"
    Event ||--o{ Waitlist : "queues"

    Booking ||--o{ Ticket : "generates"
    Booking ||--o{ Payment : "settled_by"
    Booking ||--o{ Refund : "refunded_via"
    Coupon ||--o{ Booking : "discounts"
```

---

## 3. Collection Specifications & Indexes

### 3.1 `users` (`User`)
- **Fields**: `name` (String, required), `email` (String, required, unique, lowercase), `passwordHash` (String, required, `select: false`), `role` (Enum: `CUSTOMER | ORGANIZER | ADMIN`, default `CUSTOMER`), `status` (Enum: `ACTIVE | SUSPENDED`, default `ACTIVE`), `isEmailVerified` (Boolean, default `false`), `phone` (String), `avatarUrl` (String), `bio` (String), `organizationName` (String), `tokenVersion` (Number, default `0`), `refreshTokenHash` (String, `select: false`), `emailVerificationTokenHash` (String, `select: false`), `emailVerificationExpires` (Date), `resetPasswordTokenHash` (String, `select: false`), `resetPasswordExpires` (Date), `recentlyViewedEvents` (`[{ event: ObjectId, viewedAt: Date }]`, max 12), `notificationPreferences` (`{ email: Boolean, inApp: Boolean }`), `createdAt`, `updatedAt`.
- **Indexes**: `{ email: 1 }` (unique), `{ role: 1, status: 1 }`.

### 3.2 `organizerapplications` (`OrganizerApplication`)
- **Fields**: `user` (ObjectId ref `User`, required), `organizationName` (String, required), `businessEmail` (String, required), `phone` (String, required), `website` (String), `description` (String, required), `status` (Enum: `PENDING | APPROVED | REJECTED`, default `PENDING`), `reviewedBy` (ObjectId ref `User`), `reviewedAt` (Date), `rejectionReason` (String).
- **Indexes**: `{ user: 1, status: 1 }`, `{ status: 1, createdAt: -1 }`.

### 3.3 `categories` (`Category`)
- **Fields**: `name` (String, required, unique), `slug` (String, required, unique, lowercase), `description` (String), `icon` (String), `color` (String), `isActive` (Boolean, default `true`), `displayOrder` (Number, default `0`).
- **Indexes**: `{ slug: 1 }` (unique), `{ name: 1 }` (unique), `{ isActive: 1, displayOrder: 1 }`.

### 3.4 `events` (`Event`)
- **Fields**:
  - `eventCode` (String, required, unique, uppercase, trimmed)
  - `title` (String, required, trimmed)
  - `slug` (String, required, unique)
  - `description` (String, required)
  - `category` (ObjectId ref `Category`, required)
  - `organizer` (ObjectId ref `User`, required)
  - `venueName` (String, required)
  - `venueAddress` (String, required)
  - `city` (String, required)
  - `state` (String, required)
  - `country` (String, required)
  - `location` (`{ type: 'Point', coordinates: [lng, lat] }` optional, plus explicit `latitude` & `longitude` Numbers)
  - `startDate` (Date, required)
  - `endDate` (Date, required)
  - `ticketPrice` (Number, required, min `0`)
  - `currency` (String, default `'INR'`)
  - `totalCapacity` (Number, required, integer >= 1)
  - `availableSeats` (Number, required, integer >= 0, `<= totalCapacity`)
  - `bannerUrl` (String)
  - `bannerPublicId` (String)
  - `status` (Enum: `DRAFT | PUBLISHED | CANCELLED | COMPLETED`, default `PUBLISHED`)
  - `isFeatured` (Boolean, default `false`)
  - `isTrending` (Boolean, default `false`)
  - `tags` ([String])
  - `bookingCount` (Number, default `0`)
  - `viewCount` (Number, default `0`)
  - `averageRating` (Number, default `0`)
  - `reviewCount` (Number, default `0`)
- **Indexes**:
  - `{ eventCode: 1 }` (unique)
  - `{ slug: 1 }` (unique)
  - `{ status: 1, startDate: 1 }`
  - `{ category: 1, status: 1, startDate: 1 }`
  - `{ city: 1, status: 1, startDate: 1 }`
  - `{ ticketPrice: 1, status: 1 }`
  - `{ organizer: 1, createdAt: -1 }`
  - `{ isFeatured: 1, status: 1, startDate: 1 }`
  - `{ isTrending: 1, bookingCount: -1 }`
  - Text index `{ title: 'text', description: 'text', venueName: 'text', city: 'text', tags: 'text' }`
  - `2dsphere` sparse index on `location`

### 3.5 `bookings` (`Booking`)
- **Fields**:
  - `bookingReference` (String, required, unique — e.g. `EVT-BK-20261212-XXXXXX`)
  - `user` (ObjectId ref `User`, required)
  - `event` (ObjectId ref `Event`, required)
  - `quantity` (Number, required, integer >= 1)
  - `ticketPriceSnapshot` (Number, required, min `0`)
  - `subtotalAmount` (Number, required, min `0`)
  - `discountAmount` (Number, default `0`)
  - `totalAmount` (Number, required, min `0`)
  - `coupon` (ObjectId ref `Coupon`)
  - `couponCode` (String)
  - `status` (Enum: `PENDING_PAYMENT | CONFIRMED | CANCELLED | PAYMENT_FAILED | REFUND_PENDING | REFUNDED`, default `PENDING_PAYMENT`)
  - `paymentStatus` (Enum: `PENDING | PAID | FAILED | REFUND_PENDING | REFUNDED`, default `PENDING`)
  - `paymentReference` (String)
  - `razorpayOrderId` (String)
  - `idempotencyKey` (String)
  - `seatsRestored` (Boolean, default `false`)
  - `expiresAt` (Date — reservation expiration for `PENDING_PAYMENT`)
  - `confirmedAt` (Date)
  - `cancelledAt` (Date)
  - `cancellationReason` (String)
- **Indexes**:
  - `{ bookingReference: 1 }` (unique)
  - `{ user: 1, createdAt: -1 }`
  - `{ event: 1, status: 1 }`
  - `{ status: 1, expiresAt: 1 }`
  - `{ user: 1, idempotencyKey: 1 }` (unique sparse)
  - `{ razorpayOrderId: 1 }` (sparse)

### 3.6 `tickets` (`Ticket`)
- **Fields**:
  - `ticketCode` (String, required, unique — e.g. `TKT-...`)
  - `booking` (ObjectId ref `Booking`, required)
  - `event` (ObjectId ref `Event`, required)
  - `user` (ObjectId ref `User`, required)
  - `attendeeName` (String, required)
  - `attendeeEmail` (String, required)
  - `qrPayload` (String, required — signed opaque string, no PII/secrets)
  - `qrSignature` (String, required)
  - `status` (Enum: `VALID | USED | CANCELLED`, default `VALID`)
  - `checkedInAt` (Date)
  - `checkedInBy` (ObjectId ref `User`)
- **Indexes**: `{ ticketCode: 1 }` (unique), `{ booking: 1 }`, `{ event: 1, status: 1 }`, `{ user: 1, createdAt: -1 }`.

### 3.7 `payments` (`Payment`)
- **Fields**: `booking` (ObjectId ref `Booking`, required), `user` (ObjectId ref `User`, required), `event` (ObjectId ref `Event`, required), `gateway` (String, default `'RAZORPAY'`), `amount` (Number, required — in major currency unit), `amountInPaise` (Number, required), `currency` (String, default `'INR'`), `razorpayOrderId` (String, required, unique), `razorpayPaymentId` (String, sparse unique), `razorpaySignature` (String), `status` (Enum: `CREATED | CAPTURED | FAILED | REFUNDED`, default `CREATED`), `failureReason` (String), `metadata` (Mixed), `paidAt` (Date).
- **Indexes**: `{ razorpayOrderId: 1 }` (unique), `{ razorpayPaymentId: 1 }` (unique sparse), `{ booking: 1 }`, `{ user: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`.

### 3.8 `refunds` (`Refund`)
- **Fields**: `booking` (ObjectId ref `Booking`, required), `payment` (ObjectId ref `Payment`, required), `user` (ObjectId ref `User`, required), `amount` (Number, required), `currency` (String, default `'INR'`), `razorpayRefundId` (String), `reason` (String), `status` (Enum: `PENDING | PROCESSED | FAILED`, default `PENDING`), `processedBy` (ObjectId ref `User`), `processedAt` (Date).
- **Indexes**: `{ booking: 1 }`, `{ status: 1, createdAt: -1 }`.

### 3.9 Supporting Collections
- **`notifications` (`Notification`)**: `user` (ObjectId ref `User`), `type` (Enum: `BOOKING_CONFIRMED | BOOKING_CANCELLED | PAYMENT_STATUS | EVENT_REMINDER | EVENT_UPDATE | SYSTEM`), `title`, `message`, `link`, `isRead` (Boolean, default `false`), `metadata` (Mixed). Index: `{ user: 1, isRead: 1, createdAt: -1 }`.
- **`wishlists` (`Wishlist`)**: `user` (ObjectId ref `User`), `event` (ObjectId ref `Event`). Unique compound index: `{ user: 1, event: 1 }`.
- **`reviews` (`Review`)**: `user` (ObjectId ref `User`), `event` (ObjectId ref `Event`), `rating` (Number 1..5), `title`, `comment`. Unique compound index: `{ user: 1, event: 1 }`.
- **`coupons` (`Coupon`)**: `code` (String, unique, uppercase), `discountType` (`PERCENTAGE | FIXED`), `discountValue` (Number), `maxDiscountAmount` (Number), `minOrderAmount` (Number), `usageLimit` (Number), `usedCount` (Number, default `0`), `validFrom` (Date), `validUntil` (Date), `event` (ObjectId ref `Event`, optional), `isActive` (Boolean, default `true`), `createdBy` (ObjectId ref `User`).
- **`waitlists` (`Waitlist`)**: `user` (ObjectId ref `User`), `event` (ObjectId ref `Event`), `notifiedAt` (Date). Unique compound index: `{ user: 1, event: 1 }`.
- **`platformsettings` (`PlatformSetting`)**: Singleton config document (`key: 'GLOBAL'`), `platformName`, `supportEmail`, `bookingReservationMinutes`, `platformFeePercent`, `allowOrganizerApplications`, `featuredBannerTitle`, `featuredBannerSubtitle`, `maintenanceMode`.
- **`auditlogs` (`AuditLog`)**: `actor` (ObjectId ref `User`), `action` (String), `targetType` (String), `targetId` (String), `details` (Mixed), `ipAddress` (String). Index: `{ createdAt: -1 }`, `{ actor: 1, createdAt: -1 }`.
