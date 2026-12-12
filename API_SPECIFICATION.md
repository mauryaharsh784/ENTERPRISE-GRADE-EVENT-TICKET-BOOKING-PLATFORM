# Eventify — REST API Specification (`API_SPECIFICATION.md`)

Base URL: `/api`

## 1. Standard Response & Error Envelopes

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 48,
    "totalPages": 4
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Human-readable error summary",
  "code": "INSUFFICIENT_SEATS",
  "errors": [
    { "field": "quantity", "message": "Requested tickets exceed available seats" }
  ]
}
```

---

## 2. Endpoints by Domain

### Health
- `GET /api/health` — Returns service health, uptime, and MongoDB connection readiness.

### Authentication (`/api/auth`) — Rate Limited
- `POST /api/auth/register` — Public customer registration (always assigns `CUSTOMER`).
- `POST /api/auth/login` — Authenticate and issue access token + HTTP-only refresh cookie.
- `POST /api/auth/refresh` — Rotate refresh token cookie and issue new access token.
- `POST /api/auth/logout` — Revoke refresh token and clear cookie.
- `GET /api/auth/verify-email/:token` — Verify email address.
- `POST /api/auth/resend-verification` — Resend verification email (authenticated).
- `POST /api/auth/forgot-password` — Generate reset token & dispatch email.
- `POST /api/auth/reset-password/:token` — Reset password and invalidate existing sessions.
- `PATCH /api/auth/change-password` — Authenticated password change (`currentPassword`, `newPassword`).
- `GET /api/auth/me` — Current authenticated user profile.

### Users & Customer Features (`/api/users`)
- `GET /api/users/profile` — Fetch profile + preferences.
- `PUT /api/users/profile` — Update name, phone, bio, avatar, notificationPreferences.
- `GET /api/users/recently-viewed` — Fetch user's recently viewed events.
- `POST /api/users/recently-viewed/:eventId` — Record event view.
- `POST /api/users/organizer-application` — Apply to become an organizer (authenticated customer).
- `GET /api/users/organizer-application/me` — View own organizer application status.

### Categories (`/api/categories`)
- `GET /api/categories` — List active categories (public).
- `POST /api/categories` — Create category (`ADMIN`).
- `PUT /api/categories/:id` — Update category (`ADMIN`).
- `DELETE /api/categories/:id` — Delete/deactivate category (`ADMIN`).

### Events (`/api/events`)
> **Routing Note**: Static routes (`/search`, `/featured`, `/trending`, `/calendar`, `/recommendations`) are registered **before** `/:id` to prevent Express parameter shadowing.

- `GET /api/events` — List upcoming published events with pagination, sorting, and filtering (`category`, `city`, `venue`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `featured`, `trending`, `includeSoldOut`, `lat`, `lng`, `radiusKm`).
- `GET /api/events/search` — Full-text + multi-criteria event search (`q`, `category`, `city`, `venue`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`).
- `GET /api/events/featured` — Featured upcoming events.
- `GET /api/events/trending` — Trending upcoming events.
- `GET /api/events/:id` — Get single event details + organizer summary + similar recommendations.
- `GET /api/events/:id/similar` — Similar events in same category/city.
- `POST /api/events` — Create event (`ORGANIZER` or `ADMIN`; supports multipart banner upload or URL).
- `PUT /api/events/:id` — Update event (`ORGANIZER` owner or `ADMIN`).
- `DELETE /api/events/:id` — Delete or cancel event subject to active booking rules (`ORGANIZER` owner or `ADMIN`).
- `POST /api/events/:id/add-seats` — Atomically add capacity/available seats (`ORGANIZER` owner or `ADMIN`).
- `POST /api/events/:id/waitlist` — Join waitlist for sold-out event (`CUSTOMER`+).
- `GET /api/events/:id/reviews` — List event reviews + rating distribution.
- `POST /api/events/:id/reviews` — Submit review for event (authenticated user).

### Bookings (`/api`)
- `POST /api/events/:id/book` — Book tickets (supports `quantity`, optional `couponCode`, optional `idempotencyKey`, and `paymentMode: 'RAZORPAY' | 'FREE'`). Atomically decrements seats and creates `PENDING_PAYMENT` (or `CONFIRMED` if free ticket `ticketPrice === 0`).
- `GET /api/bookings/me` — Current user's bookings with pagination & status filter.
- `GET /api/bookings/:id` — Booking details + associated tickets & payment summary (owner, event organizer, or admin).
- `POST /api/bookings/:id/cancel` — Cancel booking before event start, restore seats idempotently, and trigger refund workflow if paid.

### Payments (`/api/payments`)
- `POST /api/payments/create-order` — Create/fetch Razorpay Order for a `PENDING_PAYMENT` booking.
- `POST /api/payments/verify` — Verify Razorpay HMAC-SHA256 signature, confirm booking idempotently, issue QR tickets, send confirmation notification/email.
- `POST /api/payments/failure` — Record payment failure and atomically release reserved seats (`seatsRestored: true`).
- `POST /api/payments/webhook` — Razorpay server-to-server webhook (`x-razorpay-signature` verified against raw body).
- `GET /api/payments/me` — Customer transaction history.

### Digital Tickets (`/api/tickets`)
- `GET /api/tickets/me` — List all digital tickets owned by current user.
- `GET /api/tickets/:id` — Ticket details + QR data URL.
- `GET /api/tickets/:id/pdf` — Download styled PDF ticket (`application/pdf`).
- `POST /api/tickets/verify` — Verify and optionally redeem (`redeem: true`) a ticket via `ticketCode` + `qrSignature` (`ORGANIZER` for own event or `ADMIN`).

### Wishlist, Notifications & Coupons
- `GET /api/wishlist` — Get user's wishlist.
- `POST /api/wishlist/:eventId` — Toggle or add event to wishlist.
- `DELETE /api/wishlist/:eventId` — Remove event from wishlist.
- `GET /api/notifications` — List notifications + unread count.
- `PATCH /api/notifications/:id/read` — Mark single notification read.
- `PATCH /api/notifications/read-all` — Mark all notifications read.
- `POST /api/coupons/validate` — Validate promo code against event & quantity (`subtotal` preview).

### Organizer Dashboard (`/api/organizer`) — Role: `ORGANIZER` or `ADMIN`
- `GET /api/organizer/overview` — KPIs (total events, upcoming, tickets sold, available seats, gross revenue, booking trends).
- `GET /api/organizer/events` — Events owned by current organizer.
- `GET /api/organizer/bookings` — Bookings across organizer's events (filterable by event & status).
- `GET /api/organizer/events/:id/attendees` — Attendee list for own event.
- `GET /api/organizer/events/:id/attendees/export` — CSV export of attendees for own event.
- `GET /api/organizer/reports/revenue` — Revenue breakdown & CSV export.
- `POST /api/organizer/coupons` — Create promo code for own events.
- `GET /api/organizer/coupons` — List own promo codes.

### Admin Dashboard (`/api/admin`) — Role: `ADMIN`
- `GET /api/admin/overview` — Platform KPIs, monthly revenue, popular events, recent transactions.
- `GET /api/admin/users` — Paginated user list with search/role/status filter.
- `PATCH /api/admin/users/:id/status` — Activate/suspend user + revoke tokens + audit log.
- `GET /api/admin/organizer-applications` — List organizer onboarding applications.
- `PATCH /api/admin/organizer-applications/:id` — Approve or reject organizer application + audit log.
- `GET /api/admin/events` — All events across all organizers.
- `PATCH /api/admin/events/:id/flags` — Toggle `isFeatured` / `isTrending` / `status`.
- `GET /api/admin/bookings` — All platform bookings.
- `GET /api/admin/payments` — All platform transactions.
- `GET /api/admin/refunds` — List refund requests.
- `PATCH /api/admin/refunds/:id/process` — Process/complete refund + audit log.
- `POST /api/admin/notifications/broadcast` — Send platform/event announcement notifications.
- `GET /api/admin/reports` — Platform revenue & booking performance reports (+ CSV export).
- `GET /api/admin/settings` / `PUT /api/admin/settings` — Manage `PlatformSetting`.
- `GET /api/admin/audit-logs` — Inspect sensitive administrative actions.
