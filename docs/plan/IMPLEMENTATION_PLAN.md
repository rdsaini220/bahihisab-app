# BahiHisab — End-to-End Implementation Plan

> **Monorepo-Aware Roadmap:** Maps BahiHisab requirements directly onto the existing `bahihisab-monorepo` (`apps/api-app`, `apps/worker-app`, `apps/admin-web`, `packages/common`, `packages/db`, `packages/services`, `packages/shared`, `packages/ui`, `packages/types`) plus new apps (`apps/mobile`, `apps/web`).

---

## 1. Existing Monorepo Asset Mapping (Reuse vs Build New)

### Reuse Directly (Already Built in `bahihisab-monorepo`)
| Existing Asset | How BahiHisab Reuses It |
|---|---|
| `packages/common` (`core_common`) | `BRAND` config (`BahiHisab`), `ManagedException`, i18n (`en`/`hi`), JWT, async bcrypt, exact `Decimal` money utils (`to_decimal`, `quantize_money`), idempotency middleware |
| `packages/services` (`core_services`) | S3/R2/GCS storage factory (bill photos, waste proofs, PDFs), Redis `CacheManager` & locks, MSG91 SMS OTP, Brevo/SMTP email, AI provider factory (Groq/OpenAI — extend for Vision OCR!), FCM push, Task dispatcher |
| `apps/api-app` modules | `otp` & `auth` patterns, `attachments` (presigned upload + compression), `imports` (streaming CSV/XLSX parser pattern), `reports/export_utils.py` (BOM CSV & XLSX helpers), `app_version`, `maintenance`, `idempotency`, `monitoring` |
| `apps/worker-app` | Async background worker for OCR extraction, Excel bulk import, PDF generation, subscription expiry sweep, and `integration_outbox` webhook delivery |
| `apps/admin-web` + `packages/ui` + `packages/shared` | Next.js App Router shell, NextAuth, TanStack Table wrappers, theme customizer, `BRAND_CONFIG`, `audit-logs`, `app-version`, `settings`, `notifications`, `contacts`, `analytics` |

### Build New for BahiHisab
| New Component | Location | Scope |
|---|---|---|
| **Domain Models & Migrations** | `packages/db/src/core_db/models/` + Alembic | 25 tables (`shops`, `shop_members`, `products`, `product_batches`, `stock_movements`, `invoices`, `invoice_items`, `invoice_qr_tokens`, `purchases`, `purchase_items`, `waste_logs`, `integration_outbox`, `plans`, `plan_prices`, `features`, `plan_features`, `shop_subscriptions`, `subscription_payments`, `shop_usage_counters`, `global_products`, `coupons`, `system_settings`, etc.) |
| **Shop API Modules** | `apps/api-app/app/modules/` | `shops`, `shop_members`, `products`, `inventory`, `invoices`, `purchases`, `waste_logs`, `sync`, `billing_reports`, `subscriptions`, `qr_invoices` |
| **Admin API & UI Modules** | `apps/api-app/app/modules/admin/` + `apps/admin-web/src/features/` | Shops governance, Plans/Prices/Feature Flags matrix, Coupons, Payments/GST, Global Barcode Catalog & review queue, OCR Debug Viewer, Outbox Monitor, Business-Type Templates |
| **Mobile App** | `apps/mobile/` *(new Expo app)* | React Native Expo + NativeWind + `react-native-vision-camera` + WatermelonDB + ESC/POS Bluetooth thermal printing + 16 UI screens |
| **Shop Web Dashboard** | `apps/web/` *(new Next.js app)* | Bulk Excel/CSV product import, full inventory, purchases, invoice designer, barcode sticker PDF sheet, public `/i/[short_token]` Smart QR invoice preview, team & reports |

---

## 2. Phased Implementation Roadmap

### Phase 0: Alignment, Foundations & Repo Hygiene (Week 1)
**Goal:** Lock architecture decisions and prepare clean dev environment before writing feature code.
- [ ] Resolve the 5 open decisions in [README.md](./README.md) (design tokens `Roboto` vs `Inter`, isolated DB vs shared DB, auth OTP rules, QR encryption key management, exact INR plan pricing).
- [ ] Update minor schema gaps identified in [DATABASE_AND_ARCHITECTURE.md](./DATABASE_AND_ARCHITECTURE.md) (`purchases.ocr_status` add `'failed'`, add `ocr_provider`/`ocr_confidence_score`, `waste_logs.reason` add `'theft'`).
- [ ] Refresh local dev environment (`uv sync`, `pnpm install`, create PostgreSQL DB).
- [ ] Expand `docs/` into deep-level subfolders (`01-product/` → `07-qa-and-launch/`) starting with OpenAPI contracts & Smart JSON QR `v1.0` schema.
- [ ] Seed baseline `plans` (`free`, `starter`, `pro`, `enterprise`), `plan_prices` (`0/1/3/6/9/12`M), `features`, `plan_features`, and `business_type` templates in `system_settings`.

**Exit Criteria:** Approved deep-level specs, clean DB migrations dry-run, passing compile/tests/typechecks.

---

### Phase 1: Core MVP — Scan, Bill, Pay & Basic Admin (Weeks 2–5)
**Goal:** A shopkeeper can onboard in < 2 minutes, add/scan products, generate bills offline/online, collect UPI payments, share on WhatsApp, and view daily sales.

**Backend & DB (`packages/db`, `apps/api-app`, `apps/worker-app`):**
- [ ] Migrations for: `shops`, `shop_members`, `products`, `product_batches`, `stock_movements`, `invoices`, `invoice_items`, `plans`, `plan_prices`, `features`, `plan_features`, `shop_subscriptions`, `subscription_payments`, `shop_usage_counters`.
- [ ] Mobile OTP auth endpoints issuing shop-scoped JWT (`user_id`, `shop_id`, `role`).
- [ ] Shop setup & business-type config CRUD (`POST /shops`, `GET/PATCH /shops/me`).
- [ ] Products CRUD + fast indexed barcode lookup (`GET /products/barcode/{code}` with Redis cache).
- [ ] Bulk Excel/CSV product import endpoint reusing streaming parser from `app/modules/imports/`.
- [ ] Invoices create (`POST /invoices`) with atomic `stock_movements` deduction, `invoice_number` sequencing, and `client_sync_id` idempotency.
- [ ] Offline delta sync endpoints (`POST /sync/push`, `GET /sync/pull?since=`).
- [ ] Basic Daily Sales & payment split report (`GET /reports/summary?range=today|week|month`).
- [ ] Subscription guard middleware (`check_feature`, `check_limit`) + Razorpay/Cashfree webhook handler + usage counter tracking.

**Mobile App (`apps/mobile`):**
- [ ] Initialize Expo + NativeWind + design tokens (`#07382D`, `#00AF66`, `#A3E635`, `#FFFFFF`, `Roboto`, `tabular-nums`) + WatermelonDB local schema.
- [ ] Screens: `1` (Login/OTP), `2` (Business-Type Setup), `3` (Home Dashboard), `4` (Barcode Scanner & Live Cart), `5a` (Quick Add Modal), `6` (Checkout + Dynamic UPI QR + WhatsApp Share + PDF), `7` (Smart Add Product), `8` (Inventory Hub), `11` (Basic Sales Summary), `14` (Settings + BahiPen Coming Soon card).

**Shop Web Dashboard (`apps/web`) — MVP Slice:**
- [ ] OTP Login, Product List, Bulk Excel/CSV Import, Basic Daily Sales Report.

**Super Admin (`apps/admin-web`) — Phase 1:**
- [ ] Executive Dashboard (basic counts + revenue).
- [ ] Shops & Tenants list + detail drawer + manual plan/trial assignment.
- [ ] Plans, `0/1/3/6/9/12`M Pricing Matrix & Feature Flags CRUD.
- [ ] Payments list + immutable Audit Logs viewer.

**Phase 1 QA & Exit Criteria:** Pilot test with **3–5 local shops** (Kirana/stationery); verify 5-item checkout `< 30s`, offline bill creation → reconnect sync with **0 duplicates**, accurate `Decimal` totals, and `shop_id` tenant isolation tests.

---

### Phase 2: Smart Features — OCR, Smart JSON QR, Alerts, Designer & Catalog (Weeks 6–9)
**Goal:** Deliver the signature differentiators that save shopkeepers hours and eliminate expiry/waste losses.

**Backend & Worker:**
- [ ] Migrations for: `purchases`, `purchase_items`, `waste_logs`, `invoice_qr_tokens`, `global_products`, `coupons`.
- [ ] Purchase Bill Photo OCR pipeline (`POST /purchases/ocr` → presigned S3/R2 upload → Redis worker → Vision LLM JSON extraction → `POST /purchases/{id}/confirm` atomic batch & stock update).
- [ ] Smart JSON Invoice QR generator (`inline_json` / `hybrid_url` AES-256) + decode endpoint (`GET /invoices/qr/{short_token}`) + public web preview page (`bahihisab.com/i/[short_token]`).
- [ ] Stock Alerts endpoint (`GET /inventory/alerts?type=low_stock|expiring|out_of_stock`) + `POST /waste-logs` atomic deduction & cost loss calc.
- [ ] Custom Invoice Designer persistence (`PATCH /shops/me/invoice-config`) + PDF template renderer (58mm, 80mm, A4, Minimal).
- [ ] Profit & Margin, Expiry/Waste Loss & Top Selling reports + PDF/Excel exports.
- [ ] Coupons/Promo validation in subscription checkout.

**Mobile & Web:**
- [ ] Screens: `5b` (Purchase Bill Photo Scan & Review), `6` (Smart JSON QR tab), `9` (Expiring Soon / Out of Stock / Low Stock Alerts), `10` (Damaged/Waste Entry), `12` (Invoice Designer with live preview), `15` (Scan Supplier Invoice QR + Gallery import).
- [ ] Bluetooth ESC/POS thermal printing (`58mm`/`80mm`) + Custom Barcode/QR sticker PDF generator for loose items.

**Super Admin (`apps/admin-web`) — Phase 2:**
- [ ] Global Master Barcode Catalog (`global_products`) + Crowd-sourced Review Queue (`Approve`/`Edit`/`Merge`) + Bulk CSV upload.
- [ ] OCR Purchase Bill Monitor (side-by-side image vs JSON debugger + 1-click retry).
- [ ] Business-Type Module Templates editor + Coupons CRUD + Targeted Broadcast Banners.

**Phase 2 QA & Exit Criteria:** OCR extraction test set passes review/confirm without stock drift; large & small invoices encode/decode reliably via Smart QR; expiry & waste loss totals match `stock_movements` 100%.

---

### Phase 3: Scale & Ecosystem — Multi-Role Teams, BahiPen Sync & ERPs (Weeks 10–13)
**Goal:** Unlock larger shops (multiple staff) and build ecosystem lock-in via BahiPen, Tally, and Marg.

**Backend & Worker:**
- [ ] Migration for `integration_outbox`.
- [ ] Multi-role team management (`POST /shops/{id}/members`, `PATCH /shops/{id}/members/{uid}`) enforcing `max_team_members` + granular `permissions_json` middleware across all routes.
- [ ] Transactional event emission into `integration_outbox` (`invoice.created`, `purchase.confirmed`, `waste.logged`).
- [ ] Webhook dispatcher worker with exponential backoff retries & dead-letter visibility.
- [ ] **BahiPen** account link (via `mobile_number` OTP consent) & ledger sync adapter.
- [ ] **Tally / Marg** JSON export & connector APIs.
- [ ] Subscription renewal queuing job, expiry fallback job, B2B GST Invoice PDF auto-generator, automated refunds.

**Mobile & Admin:**
- [ ] Screen `13` (Team & Multi-Role Management + permission summary matrix).
- [ ] Activate `Link with BahiPen` flow inside Screen `14`.
- [ ] Admin Phase 3: `integration_outbox` Monitor (retry/purge), QR decode health metrics, B2B GST PDF downloads, Force Update & Maintenance Mode controls.

**Phase 3 QA & Exit Criteria:** RBAC permission matrix 100% covered by automated tests; BahiPen webhook idempotency verified; load test barcode lookup, checkout, and delta sync under concurrency.

---

### Phase 4: Production Hardening & Launch Readiness
- [ ] Security audit: zero cross-tenant `shop_id` leaks (BOLA tests), AES-256 QR key rotation, rate limits on OTP/OCR/QR decode, immutable admin audit logs verified.
- [ ] Monitoring & alerts: Prometheus metrics, OCR failure-rate alerts, payment webhook failure alerts, outbox lag alerts.
- [ ] Pre-commit / CI gates (per [AGENTS.md](../../AGENTS.md)):
  - `compileall`, `pytest`, `pyright` for Python apps
  - `tsc --noEmit` & production build for Next.js apps (`apps/web`, `apps/admin-web`)
  - E2E mobile smoke test on low-end Android devices (camera speed, offline restart, Bluetooth printer).
- [ ] Launch materials: landing page (`bahihisab.com`), GST terms/privacy/DPDP policy, Play Store listing (`com.bahihisab.app`), onboarding video in Hindi/Hinglish.

---

## 3. Core API Surface Summary

| Domain | Endpoints |
|---|---|
| **Auth** | `POST /api/v1/auth/otp/send`, `POST /api/v1/auth/otp/verify` |
| **Shops & Team** | `POST /api/v1/shops`, `GET/PATCH /api/v1/shops/me`, `PATCH /api/v1/shops/me/invoice-config`, `POST /api/v1/shops/{id}/members`, `PATCH /api/v1/shops/{id}/members/{uid}` |
| **Products & Catalog** | `GET /api/v1/products`, `POST /api/v1/products`, `GET /api/v1/products/barcode/{code}`, `POST /api/v1/products/import`, `GET /api/v1/inventory/alerts?type=low_stock\|expiring\|out_of_stock` |
| **Billing & QR** | `POST /api/v1/invoices`, `GET /api/v1/invoices`, `GET /api/v1/invoices/qr/{short_token}`, `GET /api/v1/invoices/{id}/pdf` |
| **Purchases & OCR** | `POST /api/v1/purchases/ocr`, `GET /api/v1/purchases/{id}`, `POST /api/v1/purchases/{id}/confirm` |
| **Waste** | `POST /api/v1/waste-logs`, `GET /api/v1/waste-logs` |
| **Sync** | `POST /api/v1/sync/push`, `GET /api/v1/sync/pull?since=<iso_ts>` |
| **Reports** | `GET /api/v1/reports/summary?range=today\|week\|month`, `GET /api/v1/reports/export` |
| **Subscriptions** | `GET /api/v1/plans`, `POST /api/v1/subscriptions/checkout`, `POST /api/v1/subscriptions/webhook`, `GET /api/v1/subscriptions/me` |
| **Admin** | `/api/v1/admin/dashboard`, `/shops`, `/plans`, `/plan-prices`, `/features`, `/coupons`, `/payments`, `/global-products`, `/ocr-jobs`, `/outbox`, `/system-settings`, `/audit-logs` |

---

## 4. Recommended Next Deep-Level Step
Create the detailed subfolder specs inside `docs/` one domain at a time (starting with whichever area you want to build first):
1. `docs/02-architecture/` — Smart JSON Invoice QR `v1.0` specification, Offline Delta Sync protocol, OCR JSON contract
2. `docs/03-database/` — Final Alembic-ready PostgreSQL DDL + constraints + seed data
3. `docs/04-api/` — Complete request/response OpenAPI contracts per module
4. `docs/05-mobile-app/` — Screen specs, WatermelonDB schema, scanner & thermal printer implementation guide
