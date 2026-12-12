# Eventify — System Architecture

## 1. Architectural Overview

Eventify is an enterprise-grade, full-stack **Event Discovery & Ticket Booking Platform** built with a modular **three-tier architecture**:

1. **Presentation Layer (SPA)**: React 18+, Vite, Tailwind CSS, TanStack Query, React Router DOM, React Hook Form + Zod, Framer Motion, Recharts, Lucide React, Sonner. Designed strictly in a **light-theme-only** design system (`#FFFFFF` primary surface, `#F8FAFC` secondary surface, `#6D4AFF` primary accent, `#111827` primary text).
2. **Application Layer (REST API)**: Node.js + Express.js (ES Modules) structured in strict separation of concerns:
   `Routes -> Middleware -> Controllers -> Services -> Models`
   - **Routes**: Endpoint registration, route ordering (static routes such as `/api/events/search` before parameterized `/:id`), and middleware composition.
   - **Middleware**: JWT authentication, RBAC authorization, ownership verification, Zod request validation, rate limiting, Helmet/CORS security, Multer upload filtering, and centralized error handling.
   - **Controllers**: Thin HTTP adapters parsing validated payloads and delegating to services, returning standardized JSON envelopes.
   - **Services**: Domain business logic, transactional orchestration, atomic inventory updates, Razorpay cryptographic verification, QR/PDF generation, email dispatch, and CSV reporting.
   - **Models**: Mongoose schemas with schema-level constraints, pre-save hooks, compound indexes, and clean references.
3. **Persistence & External Integrations**:
   - **MongoDB (v8.2+)** via Mongoose ODM (persistent database; supports single-node Replica Set `rs0` for multi-document ACID transactions alongside atomic conditional `$inc` inventory updates).
   - **Razorpay Test Mode**: Server-controlled order creation, HMAC-SHA256 signature verification, idempotent callback/webhook processing, and refund lifecycle.
   - **QRCode & PDFKit**: Signed opaque ticket verification tokens rendered into QR codes and downloadable PDF tickets.
   - **Nodemailer**: Transactional emails (email verification, password reset, booking confirmation, cancellation, event updates) with SMTP/Ethereal/JSON transport configurability.
   - **Cloudinary (Optional/Preferred)**: Signed/server-proxied event banner uploads with Multer validation and safe local fallback when unconfigured.

```mermaid
flowchart LR
    Client["React SPA (Vite + TanStack Query)"] -->|HTTPS / REST + Cookies| Gateway["Express API + Helmet + RateLimit"]
    Gateway --> AuthMW["Auth / RBAC / Zod Middleware"]
    AuthMW --> Controllers["Controllers"]
    Controllers --> Services["Domain Services"]
    Services --> Mongo[("MongoDB (Replica Set / Atomic Ops)")]
    Services --> Razorpay["Razorpay Test Mode API"]
    Services --> Mail["Nodemailer SMTP"]
    Services --> Cloud["Cloudinary / Storage"]
    Services --> Tickets["QRCode + PDFKit Engine"]
```

---

## 2. Complete Repository Folder Structure

```text
eventify/
├── .gitignore
├── README.md
├── SYSTEM_ARCHITECTURE.md
├── DATABASE_DESIGN.md
├── API_SPECIFICATION.md
├── IMPLEMENTATION_PLAN.md
├── docker-compose.yml                 # Local MongoDB Replica Set (rs0) setup
├── scripts/
│   └── start-mongo-rs.ps1             # Native Windows MongoDB Replica Set helper
├── postman/
│   └── Eventify.postman_collection.json
├── prompts/
│   └── README.md                      # Instructions for raw AI conversation exports
├── backend/
│   ├── package.json
│   ├── jest.config.js
│   ├── .env.example
│   ├── .eslintrc.json
│   ├── .prettierrc
│   └── src/
│       ├── app.js                     # Express app setup (middleware, routes, error handler)
│       ├── server.js                  # DB connection, graceful shutdown, scheduled cleanup
│       ├── config/
│       │   ├── env.js                 # Validated environment config
│       │   ├── db.js                  # Mongoose connection + transaction capability probe
│       │   ├── razorpay.js            # Razorpay SDK client
│       │   ├── mailer.js              # Nodemailer transporter
│       │   └── cloudinary.js          # Cloudinary config
│       ├── constants/
│       │   ├── roles.js               # CUSTOMER, ORGANIZER, ADMIN
│       │   ├── statuses.js            # Booking, Payment, Event, Ticket, Refund enums
│       │   └── errorCodes.js          # Standardized domain error codes
│       ├── models/
│       │   ├── User.js
│       │   ├── OrganizerApplication.js
│       │   ├── Category.js
│       │   ├── Event.js
│       │   ├── Booking.js
│       │   ├── Ticket.js
│       │   ├── Payment.js
│       │   ├── Refund.js
│       │   ├── Notification.js
│       │   ├── Wishlist.js
│       │   ├── Review.js
│       │   ├── Coupon.js
│       │   ├── Waitlist.js
│       │   ├── PlatformSetting.js
│       │   └── AuditLog.js
│       ├── middleware/
│       │   ├── auth.middleware.js
│       │   ├── role.middleware.js
│       │   ├── validate.middleware.js
│       │   ├── rateLimit.middleware.js
│       │   ├── upload.middleware.js
│       │   └── error.middleware.js
│       ├── validators/
│       │   ├── auth.validator.js
│       │   ├── event.validator.js
│       │   ├── booking.validator.js
│       │   ├── payment.validator.js
│       │   ├── review.validator.js
│       │   ├── coupon.validator.js
│       │   └── admin.validator.js
│       ├── services/
│       │   ├── auth.service.js
│       │   ├── user.service.js
│       │   ├── organizer.service.js
│       │   ├── category.service.js
│       │   ├── event.service.js
│       │   ├── booking.service.js
│       │   ├── payment.service.js
│       │   ├── ticket.service.js
│       │   ├── pdf.service.js
│       │   ├── notification.service.js
│       │   ├── email.service.js
│       │   ├── review.service.js
│       │   ├── coupon.service.js
│       │   ├── report.service.js
│       │   └── admin.service.js
│       ├── controllers/
│       │   └── *.controller.js        # Thin HTTP controllers matching services
│       ├── routes/
│       │   ├── index.js
│       │   ├── auth.routes.js
│       │   ├── user.routes.js
│       │   ├── category.routes.js
│       │   ├── event.routes.js
│       │   ├── booking.routes.js
│       │   ├── payment.routes.js
│       │   ├── ticket.routes.js
│       │   ├── review.routes.js
│       │   ├── wishlist.routes.js
│       │   ├── notification.routes.js
│       │   ├── coupon.routes.js
│       │   ├── organizer.routes.js
│       │   └── admin.routes.js
│       ├── utils/
│       │   ├── ApiError.js
│       │   ├── ApiResponse.js
│       │   ├── asyncHandler.js
│       │   ├── pagination.js
│       │   ├── transaction.js         # Replica-set aware transaction runner
│       │   ├── crypto.js              # Secure token hashing, QR HMAC signing
│       │   ├── csv.js                 # RFC-4180 CSV exporter with injection defense
│       │   └── logger.js              # Structured request/domain logger
│       ├── seeds/
│       │   └── seed.js                # Idempotent admin/category/sample event seeder
│       └── jobs/
│           └── reservationExpiry.job.js # Releases expired PENDING_PAYMENT holds
│   └── tests/
│       ├── setup/
│       │   └── testDb.js              # Dedicated MongoDB test DB helper
│       ├── unit/
│       └── integration/
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── vitest.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    ├── .env.example
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles/
        │   └── tokens.css             # Light-theme design tokens & typography
        ├── api/
        │   ├── client.js              # Axios instance with silent refresh interceptor
        │   └── *.api.js
        ├── context/
        │   └── AuthContext.jsx
        ├── hooks/
        ├── utils/
        ├── components/
        │   ├── ui/                    # Button, Input, Modal, Badge, Skeleton, EmptyState, Pagination
        │   ├── layout/                # PublicLayout, DashboardLayout, Navbar, Footer, Sidebar
        │   ├── events/                # EventCard, EventFilters, SeatSelector, BookingSummary
        │   ├── tickets/               # TicketCard, QRPreview
        │   └── charts/                # Recharts wrappers
        ├── pages/
        │   ├── public/                # Home, Explore, Categories, EventDetails, Featured, Trending, About, Contact, Auth
        │   ├── customer/              # Overview, Profile, Bookings, BookingDetails, Tickets, Wishlist, Notifications, RecentlyViewed, Settings
        │   ├── organizer/             # Overview, MyEvents, CreateEvent, EditEvent, EventDetails, Inventory, Bookings, Attendees, Analytics, Reports, Profile
        │   └── admin/                 # Overview, Users, Organizers, Events, Bookings, Categories, Payments, Refunds, Notifications, Reports, Settings
        └── tests/
            ├── setup.js
            └── *.test.jsx
```

---

## 3. Security & Authorization Architecture

- **Public Registration Hardening**: `POST /api/auth/register` strictly assigns `role: 'CUSTOMER'` regardless of any `role` field sent in the request body (mass-assignment protection via strict Zod schemas and explicit field picking).
- **Controlled Role Escalation**:
  - **Organizer**: Users submit an `OrganizerApplication`; only an `ADMIN` can approve it, promoting the user to `ORGANIZER` and recording an `AuditLog`.
  - **Admin**: Assigned only via a secure seed script (`npm run seed`) using environment-configured credentials.
- **JWT + Refresh Token Strategy**:
  - Short-lived Access Token (15m default) returned in JSON and attached via `Authorization: Bearer <token>`.
  - Long-lived Refresh Token (7d default) stored in an `httpOnly`, `SameSite=Lax` (or `Strict`/`None` in cross-origin prod with `secure: true`) cookie, hashed with SHA-256 in the database (`refreshTokenHash`) and bound to `tokenVersion` for instant revocation on logout, password change, password reset, or account suspension.
- **Input & Query Safety**:
  - All inputs validated with Zod (`strict()`/`strip()`).
  - Query filters cast and sanitize values; regex searches escape special characters (`escapeRegex`) to prevent ReDoS.
  - Sensitive fields (`passwordHash`, `refreshTokenHash`, `resetPasswordTokenHash`, `emailVerificationTokenHash`) excluded via `select: false` and `toJSON` transforms.
- **Payment & Ticket Security**:
  - `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` stay strictly server-side.
  - Razorpay payment verification computes `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, secret)` using `crypto.timingSafeEqual`.
  - QR codes contain only `{ ticketCode, eventId, signature }` (HMAC-signed opaque token) — **never** PII, emails, phone numbers, or payment secrets.

---

## 4. Concurrency, Booking & Payment State Machine

### Booking Lifecycle & State Transitions

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Reserve seats atomically ($inc -qty)
    PENDING_PAYMENT --> CONFIRMED: Verified Razorpay signature / webhook
    PENDING_PAYMENT --> PAYMENT_FAILED: Payment failed or signature invalid (restore seats)
    PENDING_PAYMENT --> CANCELLED: User cancels or reservation expires (restore seats)
    CONFIRMED --> CANCELLED: User cancels before event start (free booking)
    CONFIRMED --> REFUND_PENDING: User cancels paid booking before event start (restore seats)
    REFUND_PENDING --> REFUNDED: Refund processed (idempotent)
```

### Inventory Concurrency Guarantee

1. **Atomic Conditional Decrement (Primary Race Guard)**:
   ```js
   const updatedEvent = await Event.findOneAndUpdate(
     {
       _id: eventId,
       status: 'PUBLISHED',
       startDate: { $gt: new Date() },
       availableSeats: { $gte: quantity }
     },
     { $inc: { availableSeats: -quantity } },
     { new: true, session }
   );
   ```
   Because MongoDB acquires a document-level write lock for `findOneAndUpdate`, two concurrent requests for the last 2 seats cannot both succeed. One succeeds; the second receives `null` and fails cleanly with `409 Conflict` (`INSUFFICIENT_SEATS`).
2. **Idempotent Seat Restoration**:
   Seat restoration during cancellation, payment failure, or reservation expiry uses a conditional status transition (`findOneAndUpdate` checking `seatsRestored: false` and valid prior status) so retries or concurrent cancel/webhook calls **never** double-restore seats!
3. **Price Snapshot & Server-Side Calculation**:
   `ticketPriceSnapshot` and `totalAmount` (including optional validated coupon discount) are computed exclusively on the server from the persisted `Event.ticketPrice` and `Coupon` document at booking creation time.
4. **Reservation Expiration Policy**:
   `PENDING_PAYMENT` bookings set `expiresAt = now + 15 minutes`. A background sweeper (`reservationExpiry.job.js`) and lazy check on booking/payment actions atomically transition expired unpaid holds to `PAYMENT_FAILED`/`CANCELLED` and restore seats once.

---

## 5. Identified Edge Cases & Mitigations

| Area | Edge Case | Mitigation |
| :--- | :--- | :--- |
| **Events** | `/api/events/search` shadowed by `/api/events/:id` | Register `/search`, `/featured`, `/trending`, `/categories` routes **before** `/:id`. |
| **Events** | Duplicate `eventCode` on create or update | Unique index on `eventCode` (normalized uppercase) + explicit service pre-check returning `409`. |
| **Booking** | Zero, negative, or decimal quantity (`0`, `-2`, `1.5`) | Zod `.int().min(1)` + Mongoose `Number.isInteger` validator returning `400`. |
| **Booking** | Concurrent booking requests exceeding `availableSeats` | Atomic `findOneAndUpdate` with `availableSeats: { $gte: qty }`. |
| **Booking** | Booking past or cancelled/draft event | Filter `status: 'PUBLISHED'` and `startDate: { $gt: now }` inside atomic query + pre-check for clear error messages. |
| **Cancellation** | Double cancellation restoring seats twice | Atomic status transition guard `seatsRestored: { $ne: true }` + status check. |
| **Cancellation** | Cancel after event `startDate` or by non-owner | Ownership check (`booking.user.equals(userId)`) + `event.startDate > now` check. |
| **Payments** | Duplicate Razorpay callback or webhook | Unique index on `razorpayPaymentId` + idempotent check if booking already `CONFIRMED`. |
| **Payments** | Payment failure leaving seats locked | Explicit `markPaymentFailed` & reservation expiry job atomically restore seats with `seatsRestored: true`. |
| **Tickets** | Duplicate QR check-in / redemption | Atomic `Ticket.findOneAndUpdate({ ticketCode, status: 'VALID' }, { status: 'USED', checkedInAt: now })`. |
| **Auth** | Public signup sending `role: "ADMIN"` | Ignore/reject client `role`; hardcode `CUSTOMER` in `auth.service.js`. |
| **Organizer** | Organizer editing/viewing another organizer's event | Service-layer ownership check `event.organizer.equals(actor._id)` unless `actor.role === 'ADMIN'`. |
| **Exports** | CSV formula injection (`=CMD()`) | Sanitize leading `=`, `+`, `-`, `@` cells in `csv.js`. |
