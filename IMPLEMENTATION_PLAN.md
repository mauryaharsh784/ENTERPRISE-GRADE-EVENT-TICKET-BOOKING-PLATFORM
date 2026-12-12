# Eventify — Implementation & TDD Roadmap (`IMPLEMENTATION_PLAN.md`)

## 1. Test-Driven Development (TDD) Protocol

Every backend domain module and key frontend workflow follows strict **RED -> GREEN -> REFACTOR**:
1. **RED**: Write automated test(s) capturing business rules, edge cases, and security constraints. Run Jest/Vitest and observe the expected failure.
2. **GREEN**: Implement the minimal clean service/controller/component code required to satisfy the tests. Run the suite and confirm pass.
3. **REFACTOR**: Extract shared helpers, tighten validation, eliminate duplication, and re-run the full regression suite before committing.

### Backend Test Infrastructure
- **Runner**: Jest (ESM mode via `node --experimental-vm-modules`) + Supertest.
- **Database**: Dedicated isolated persistent MongoDB test database (`eventify_test`), cleaned cleanly between test suites/cases without touching production/dev data.
- **Coverage**: `jest --coverage` generating verifiable LCOV/text reports.

### Frontend Test Infrastructure
- **Runner**: Vitest + React Testing Library + `@testing-library/user-event` + JSDOM.
- **Scope**: Form validation, auth flows, event discovery & filters, quantity selector & booking workflow, cancellation modal, protected role routes, organizer/admin forms, loading & error states.

---

## 2. Execution Phases

| Phase | Scope | Key TDD Targets & Deliverables |
| :--- | :--- | :--- |
| **Phase 1** | Foundation & Project Setup | Repo init, architecture docs, backend/frontend package setup, ESLint/Prettier, MongoDB RS setup scripts, Jest + Vitest harnesses, `/api/health`. |
| **Phase 2** | Database & Authentication | `User`, `OrganizerApplication`, `AuditLog` models; auth tests FIRST (register, duplicate email, invalid email, password rules, login, invalid/expired JWT, refresh rotation, RBAC, role escalation blocked, profile, password reset/change). |
| **Phase 3** | Categories & Event Management APIs | `Category`, `Event` models; event tests FIRST (create, duplicate `eventCode`, update duplicate code, delete restrictions, `/search` route precedence, name/venue/category/date/price/upcoming filters, pagination, `add-seats`, ownership checks). |
| **Phase 4** | Atomic Booking Engine | `Booking`, `Coupon`, `Waitlist` models; booking tests FIRST (1 ticket, multi-ticket, 0/negative/decimal rejection, insufficient seats, sold-out, past event, cancelled event, concurrent `Promise.all` race test, price snapshot, idempotency). |
| **Phase 5** | Booking Cancellation Engine | Cancellation tests FIRST (owner cancel, unauthorized cancel, post-start rejection, double-cancel idempotency, atomic seat restoration, price snapshot immutability). |
| **Phase 6** | Razorpay Test Mode & Refunds | `Payment`, `Refund` models; payment tests FIRST (order creation, HMAC valid/invalid signature, failed payment seat release, duplicate callback idempotency, webhook verification, refund state transitions). |
| **Phase 7** | Digital Tickets, QR & PDF | `Ticket` model; QR signing + PDFKit ticket generation + ticket verification/check-in tests (prevent duplicate redemption, no PII/secrets in QR). |
| **Phase 8** | Notifications, Reviews, Wishlist & Reports | `Notification`, `Review`, `Wishlist`, `PlatformSetting` models; email templates, wishlist, reviews, organizer CSV exports, admin analytics & settings. |
| **Phase 9** | Customer-Facing Frontend | Light-theme design tokens, `PublicLayout`, Home, Explore, Categories, Event Details, Featured/Trending, About, Contact, Auth pages, Customer Dashboard (9 pages), Razorpay Checkout UX, Ticket QR/PDF viewer. |
| **Phase 10** | Organizer Dashboard | `DashboardLayout`, Overview + Recharts analytics, My Events, Create/Edit Event + banner upload, Inventory, Bookings, Attendees + CSV export, Reports, Profile. |
| **Phase 11** | Admin Dashboard | Overview KPIs + Recharts, Users, Organizers approval/suspension, Events, Bookings, Categories, Payments, Refunds, Broadcast Notifications, Reports, Settings, Audit Logs. |
| **Phase 12** | Frontend Integration Tests | Vitest + RTL tests covering all mandatory UI workflows + coverage report. |
| **Phase 13** | Security, Performance & Verification | Full regression run (backend + frontend), production build verification, Postman collection, security review. |
| **Phase 14** | Documentation & Deployment Readiness | Comprehensive `README.md`, `docker-compose.yml`, deployment configs (`render.yaml`, `vercel.json`), screenshots/visual verification, final audit. |
