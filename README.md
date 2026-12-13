# Eventify — Enterprise Event Discovery & Ticket Booking Platform

## 1. Project Introduction
**Eventify** is a production-grade, full-stack Event Discovery, Ticket Booking, and Event Management platform engineered with React, Vite, Tailwind CSS, Node.js, Express.js, and MongoDB. It serves three distinct roles—**Customers**, **Organizers**, and **Platform Administrators**—with atomic seat inventory management, Razorpay Test Mode payment verification, HMAC-signed QR passes, downloadable PDF tickets, and comprehensive analytics dashboards.

---

## 2. Problem Statement
Online event ticketing platforms must guarantee strict data integrity under high concurrency while providing an intuitive discovery and checkout experience:
- Concurrent ticket purchases must never oversell available venue capacity.
- Payment state must stay consistent with seat inventory (failed or expired checkouts must release reserved seats without manual intervention).
- Cancellations must honor business cutoffs, prevent double seat restoration, and preserve price snapshots.
- Organizers require isolated access to only their own events, attendees, and revenue metrics, while administrators need platform-wide governance and audit trails.

---

## 3. Key Features
- **Public Event Discovery**: Editorial light-theme homepage, full-text + multi-filter search (category, venue/city, date range, price range, free/paid, weekend, sort, pagination), featured & trending collections, event details, reviews, waitlist, similar event recommendations, newsletter digest subscription (`POST /api/newsletter/subscribe`), and support/legal documentation (`/help`, `/faq`, `/privacy`, `/terms`, `/cancellation-policy`, `/refund-policy`).
- **Transactional Booking Engine**: Atomic conditional MongoDB inventory updates (`availableSeats >= quantity`), optional MongoDB Replica Set multi-document transactions, idempotency keys, server-side price snapshots, promo code discounts, and 15-minute reservation expiry sweeps.
- **Razorpay Test Mode Integration**: Server-controlled order creation, HMAC-SHA256 payment signature verification (`crypto.timingSafeEqual`), idempotent callbacks/webhooks, automatic seat release on payment failure, and `REFUND_PENDING -> REFUNDED` workflows.
- **Digital Tickets (QR + PDF)**: Cryptographically signed opaque QR payloads (no PII or secrets in QR codes), downloadable styled PDF tickets (`pdfkit`), and organizer QR check-in verification preventing duplicate ticket redemption.
- **Role-Based Dashboards**:
  - **Customer Portal (9 views)**: Overview, My Bookings, Booking Details, Digital Tickets, Wishlist, Notifications, Recently Viewed, My Profile (+ Organizer Onboarding Application), Account Settings.
  - **Organizer Studio (11 views)**: Overview + Recharts analytics, My Events, Create/Edit Event (+ banner upload), Event Details & QR Check-in Scanner, Seat Inventory Management, Bookings, Attendee List + CSV Export, Revenue Analytics & Promo Codes, Reports, Profile.
  - **Admin Console (11 views)**: Overview KPIs + Recharts Monthly Revenue, User Management (suspend/activate), Organizer Application Approval, Event Moderation (Featured/Trending), Bookings Monitor, Categories CRUD, Payments Ledger, Refund Processing, Broadcast Notifications, Platform Reports + CSV Export, Global Settings & Audit Logs.

---

## 4. Technology Stack
- **Frontend**: React 18, Vite 7, Tailwind CSS (Light-Theme Design Tokens), React Router DOM, Axios, TanStack Query, React Hook Form, Zod, Framer Motion, Recharts, Lucide React, Sonner.
- **Backend**: Node.js (ES Modules), Express.js, Mongoose ODM, JWT (`jsonwebtoken`), `bcrypt`, Zod, Helmet, `express-rate-limit`, Morgan, Multer, Razorpay SDK, Nodemailer, QRCode, PDFKit, Cloudinary.
- **Database**: MongoDB (v8.2+ persistent storage; Replica Set `rs0` scripts & Docker Compose included).
- **Testing**: Backend Jest + Supertest against persistent `eventify_test` MongoDB database; Frontend Vitest 5 + React Testing Library + JSDOM 31.

---

## 5. Architecture Overview
Detailed specifications are maintained in the repository root:
- [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) — Layering (`Routes -> Middleware -> Controllers -> Services -> Models`), security controls, concurrency model, and edge-case matrix.
- [DATABASE_DESIGN.md](DATABASE_DESIGN.md) — Entity-Relationship diagram, 15 Mongoose collections, indexes, and price-snapshot rationale.
- [API_SPECIFICATION.md](API_SPECIFICATION.md) — Complete REST endpoint contracts and response envelopes.
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) — TDD (`RED -> GREEN -> REFACTOR`) roadmap.

---

## 6. Folder Structure
```text
├── backend/
│   ├── src/
│   │   ├── config/          # Env, MongoDB, Razorpay, Nodemailer, Cloudinary
│   │   ├── constants/       # Roles, Statuses, Error Codes
│   │   ├── controllers/     # Thin HTTP handlers
│   │   ├── jobs/            # Unpaid reservation expiration sweeper
│   │   ├── middleware/      # Auth, RBAC, Zod validation, rate-limit, Multer, error handler
│   │   ├── models/          # Mongoose schemas & indexes
│   │   ├── routes/          # Modular REST routers
│   │   ├── seeds/           # Idempotent Admin, Categories, Organizer & Event seeder
│   │   ├── services/        # Core business logic & transactional services
│   │   ├── utils/           # ApiError, ApiResponse, pagination, CSV, crypto, transactions
│   │   └── validators/      # Zod request schemas
│   └── tests/               # Jest + Supertest integration suites
├── frontend/
│   └── src/
│       ├── api/             # Axios client (refresh interceptor) & domain API modules
│       ├── components/      # UI primitives, EventCard, Navbar, Footer, DashboardLayout
│       ├── context/         # AuthContext
│       ├── pages/           # public/, customer/, organizer/, admin/
│       ├── styles/          # Light-theme CSS design tokens
│       └── tests/           # Vitest + React Testing Library suites
├── postman/                 # Postman collection
├── prompts/                 # Raw AI conversation exports directory
├── scripts/                 # Windows MongoDB replica set helper
├── docker-compose.yml       # Local MongoDB Replica Set container
└── render.yaml              # Render deployment blueprint
```

---

## 7. Database Design
Core collections: `User`, `OrganizerApplication`, `Category`, `Event`, `Booking`, `Ticket`, `Payment`, `Refund`, `Notification`, `Wishlist`, `Review`, `Coupon`, `Waitlist`, `NewsletterSubscriber`, `PlatformSetting`, `AuditLog`.
- See [DATABASE_DESIGN.md](DATABASE_DESIGN.md) for full field definitions, compound indexes, text indexes, `2dsphere` location index, and partial unique indexes (`idempotencyKey`, `razorpayPaymentId`).

---

## 8. API Documentation
All endpoints return a uniform JSON envelope:
- Success: `{ "success": true, "message": "...", "data": ..., "meta": { ... } }`
- Error: `{ "success": false, "message": "...", "code": "ERROR_CODE", "errors": [] }`
- Import [postman/Eventify.postman_collection.json](postman/Eventify.postman_collection.json) into Postman or read [API_SPECIFICATION.md](API_SPECIFICATION.md) for the complete endpoint reference.

---

## 9. Authentication and Authorization
- **Public Registration (`POST /api/auth/register`)**: Strictly assigns `role: "CUSTOMER"` regardless of client payload.
- **Memory-Only Access Tokens & HttpOnly Refresh Cookies**: Short-lived (15-minute) JWT access tokens are kept strictly in JavaScript memory (never written to `localStorage` or `sessionStorage`) and sent via `Authorization: Bearer`. Refresh tokens live in 7-day `HttpOnly` cookies (`Path=/api/auth`, `SameSite=Lax` in local dev, `SameSite=None; Secure` in production), include unique `jti` identifiers, rotate on every `/api/auth/refresh`, and store `SHA-256` hashes alongside `tokenVersion` in MongoDB.
- **Concurrency, Multi-Tab Sync & CSRF Protection**: Single-flight refresh deduplication shares one in-flight refresh promise per tab, Web Locks (`navigator.locks`) serialize cross-tab rotation, `BroadcastChannel` (`eventify_auth`) synchronizes login/logout/session invalidation across open tabs, and `requireTrustedCookieRequest` blocks untrusted `Origin`/`Referer`/`Sec-Fetch-Site` CSRF requests to `/api/auth/refresh` and `/api/auth/logout`.
- **Role Escalation Controls**:
  - `ORGANIZER`: Customers submit an `OrganizerApplication`; an `ADMIN` approves it via `PATCH /api/admin/organizer-applications/:id`.
  - `ADMIN`: Provisioned exclusively via the secure seed script (`npm run seed`).

---

## 10. Booking Lifecycle
1. `POST /api/events/:id/book` validates integer quantity `>= 1`, upcoming `PUBLISHED` status, and atomically decrements `availableSeats` (`availableSeats: { $gte: quantity }`).
2. Free bookings (`totalAmount === 0`) immediately transition to `CONFIRMED` and issue signed QR tickets.
3. Paid bookings enter `PENDING_PAYMENT` with a 15-minute `expiresAt` hold. Expired holds are automatically swept to `PAYMENT_FAILED` and seats restored.
4. `POST /api/bookings/:id/cancel` verifies ownership and `event.startDate > now`, atomically marks `seatsRestored: true`, restores inventory once, cancels tickets, and initiates `REFUND_PENDING` for paid bookings.

---

## 11. Payment Lifecycle
1. `POST /api/payments/create-order` creates a Razorpay order in paise using server-computed `Booking.totalAmount`.
2. `POST /api/payments/verify` computes `HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)` using `timingSafeEqual`, confirms the booking idempotently, and issues QR tickets.
3. `POST /api/payments/failure` transitions `PENDING_PAYMENT -> PAYMENT_FAILED` and releases reserved seats.
4. `POST /api/payments/webhook` validates `x-razorpay-signature` against raw request bytes.
5. `PATCH /api/admin/refunds/:id/process` transitions `REFUND_PENDING -> REFUNDED` with audit logging.

---

## 12. Environment Variables
### Backend (`backend/.env` — copy from `backend/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `PORT` | API port (default `5000`) |
| `CLIENT_URL` / `CORS_ORIGINS` | Allowed frontend origin(s) |
| `MONGODB_URI` / `MONGODB_TEST_URI` | Persistent MongoDB URIs |
| `MONGODB_USE_TRANSACTIONS` | `auto`, `true` (Replica Set), or `false` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Token signing secrets |
| `QR_SIGNING_SECRET` | Ticket QR HMAC signing secret |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | Razorpay Test Mode credentials |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Nodemailer SMTP config (uses JSON transport when omitted) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional image upload storage (falls back to `/uploads` or URL) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Initial admin account for `npm run seed` |

### Frontend (`frontend/.env` — copy from `frontend/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_BASE_URL` | Backend API base URL (e.g. `http://localhost:5000/api`) |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay Test Key ID (never store secret in frontend) |

---

## 13. Local Installation & Setup
### Prerequisites
- Node.js `v20.19+` (verified on `v24.19.0`; required for `mongoose@^9` & `nodemailer@^10`)
- MongoDB `v7+` / `v8.2+` running locally (or Docker)

### Database Setup
- **Option A (Standalone MongoDB on `27017`)**: Ensure MongoDB service is running on `127.0.0.1:27017`.
- **Option B (Replica Set `rs0` for full multi-doc ACID transactions)**:
  - Via Docker: `docker compose up -d`
  - Or via native Windows `mongod` helper: `powershell -ExecutionPolicy Bypass -File .\scripts\start-mongo-rs.ps1` (starts `rs0` on port `27018`; set `MONGODB_URI=mongodb://127.0.0.1:27018/eventify?replicaSet=rs0`).

### Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Idempotently seeds Admin, Demo Organizer, Demo Customer, 10 Categories, 26 Future Demo Events & Coupon
npm run dev
```

### Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## 14. Running Tests & Coverage Reports
### Backend (Jest + Supertest + Persistent `eventify_test` DB)
```bash
cd backend
npm test
npm run test:coverage
```
**Observed Test Results**:
- **9 / 9 suites passed, 65 / 65 tests passed** (`health`, `auth`, `categories`, `events`, `bookings`, `payments`, `tickets`, `platform`, `securityHardening`).
- *Earlier baseline coverage (`jest --coverage` on 40 tests before Priority 1 & UI polish additions)*: `68.43%` Statements | `49.84%` Branches | `69.68%` Functions | `69.60%` Lines (`src/models` 98.88%, `src/validators` 95.65%, `pdf.service.js` 100%, `ticket.service.js` 82.69%).

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm test
npm run test:coverage
```
**Observed Test Results**:
- **10 / 10 test files passed, 38 / 38 tests passed** (`App`, `auth`, `events`, `booking`, `protectedAndAdmin`, `phase1Fixes`, `phase2Dashboard`, `phase3Polish`, `uiPolishRegression`, `tokenSecurity`).
- **Dependency Security**:
  - `npm audit --omit=dev`: **0 production vulnerabilities** in both `backend/` (`bcrypt@^6.0.0`, `mongoose@^9.13.4`, `nodemailer@^10.6.6`, `zod@^4.6.7`, `multer@^2.5.0`) and `frontend/` (`zod@^4.6.7`, `@hookform/resolvers@^7.0.15`, `react-hook-form@^7.93.0`).
  - `frontend/` full `npm audit`: **0 vulnerabilities** across all production and dev dependencies (`vite@^7.3.8`, `@vitejs/plugin-react@^5.2.0`, `vitest@^5.1.2`, `jsdom@^31.2.0`).
  - `backend/` full `npm audit`: **20 moderate dev-only advisories** strictly within offline dev/test dependencies (`glob <=14.0.5` under `jest@29.7.0`, where `npm audit fix --force` proposes an incompatible downgrade to `jest@19`, and `minimatch` under `nodemon@3.1.14`), neither of which is installed or executed in production (`render.yaml` runs `node src/server.js`).
- *Earlier baseline coverage (`vitest --coverage` on 23 tests before UI polish additions)*: `44.31%` Statements | `70.25%` Branches | `30.57%` Functions | `44.31%` Lines (`ProtectedRoute.jsx` 100%, `EventCard.jsx` 94.84%, `ExploreEventsPage.jsx` 91.54%, `HomePage.jsx` 80.43%).

---

## 15. Screenshots & UI Verification
To preview the light-theme UI locally after running `npm run seed`, start both servers and inspect:
- Public Discovery (`/`), Explore Filters (`/events`), Event Checkout (`/events/:id`), Customer Passes (`/dashboard/tickets`), Organizer Recharts Studio (`/organizer`), and Admin Console (`/admin`).

---

## 16. Deployment Guide
1. **MongoDB Atlas**: Provision an M0/M10 cluster (Atlas runs as a replica set natively, enabling multi-document ACID transactions automatically) and whitelist backend egress.
2. **Backend (Render)**: Deploy using [render.yaml](render.yaml) with `rootDir: backend`, `buildCommand: npm ci`, `startCommand: npm start`, `healthCheckPath: /api/health`, `NODE_ENV=production`, and configure production environment secrets (`CORS_ORIGINS=https://your-app.vercel.app`, `MONGODB_URI`, `JWT_*`, `RAZORPAY_*`). Express enables `trust proxy: 1` and issues `HttpOnly; Secure; SameSite=None; Path=/api/auth` refresh cookies when `NODE_ENV=production`.
3. **Frontend (Vercel)**: Deploy `frontend/` with build command `npm run build`, output directory `dist`, SPA routing via [frontend/vercel.json](frontend/vercel.json), and set `VITE_API_BASE_URL` (e.g. `https://eventify-backend.onrender.com/api`) + `VITE_RAZORPAY_KEY_ID`.

---

## 17. Known Limitations
- **Cross-Site Cookie Restrictions (Safari ITP / Strict Tracking Prevention)**: Separate public-suffix domains (`*.vercel.app` -> `*.onrender.com`) rely on third-party `SameSite=None; Secure` cookies to restore sessions on reload. Browsers with strict third-party cookie blocking enabled (such as Safari ITP) may block cross-site cookies unless custom subdomains sharing the same root domain (e.g. `app.yourdomain.com` + `api.yourdomain.com`) or a Vercel `/api/*` rewrite proxy are configured.
- Payment gateway order creation uses a deterministic test-mode fallback envelope when `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` are not configured with live Razorpay Test Mode dashboard keys; live Checkout modal opening requires real `rzp_test_...` keys.
- Transactional email delivery supports **Resend HTTPS API** (`RESEND_API_KEY`) and **Gmail / custom SMTP** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`); automated tests (`NODE_ENV=test`) use Nodemailer `jsonTransport`, while non-test password-reset requests fail honestly with HTTP `503` if no email credentials are configured.
- Application runtime enforces `MONGODB_URI` pointing to the MongoDB Atlas `eventify` database with no local MongoDB fallback, while automated tests stay isolated on `MONGODB_TEST_URI` (`eventify_test`).
- Image uploads fall back to local `backend/uploads/` storage when Cloudinary credentials are not set (ephemeral on stateless PaaS hosts unless Cloudinary is configured).

---

## 18. Future Improvements
- Seat-map / tiered pricing zones (VIP, General Admission, Early Bird) per event.
- Redis-backed distributed rate limiting and BullMQ async job queues for bulk email campaigns and waitlist alerts.
- End-to-end Playwright browser suite against live backend + Razorpay test checkout iframe.

---

## 19. My AI Usage
- **AI Tools Used**: Antigravity AI coding assistant (Google DeepMind) powered by Gemini.
- **Tasks Assisted**: Architecture specification drafting, incremental TDD test scaffolding, Mongoose schema & index design, atomic booking/cancellation concurrency patterns, Razorpay HMAC verification, PDF/QR ticket generation, React + Tailwind light-theme UI implementation, and Vitest/Jest debugging.
- **How AI-Generated Code Was Reviewed**: Every backend service was reviewed for ownership isolation, mass-assignment protection, input validation, and concurrency safety (including catching and fixing MongoDB compound sparse index vs `partialFilterExpression` behavior on `idempotencyKey`, and Axios token retrieval timing in `client.js`).
- **How Test Cases Were Verified**: Every backend module followed `RED -> GREEN -> REFACTOR` execution against a real persistent MongoDB instance (`eventify_test`), and frontend workflows were verified via Vitest + React Testing Library plus a full Vite production build (`npm run build`).
- **Personal Reflection**: Using strict TDD first kept the AI-assisted implementation focused on real edge cases (race conditions, double-cancellation seat restoration, signature tampering, and role escalation) rather than superficial boilerplate.
- **Git Attribution Note**: All commits were authored and committed by `Harsh Maurya <mauryaharsh784@gmail.com>`; earlier commits included GitHub `Co-authored-by: Antigravity` trailers, which caused GitHub to list Antigravity under Contributors. Repository-local Git config is pinned to `Harsh Maurya <mauryaharsh784@gmail.com>`, and new commits omit `Co-authored-by` trailers while keeping AI disclosure here and in `prompts/`.
- **Conversation History Reminder**: Export the complete, raw AI conversation transcript(s) into the [`prompts/`](prompts/README.md) directory before final submission.
