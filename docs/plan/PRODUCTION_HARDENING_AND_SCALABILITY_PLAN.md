# BahiHisab — Production Hardening, Admin Unification & Scalability Plan

> **Purpose:** Complete step-by-step fix & hardening plan to take `apps/api-app`, `apps/worker-app`, and `apps/admin-web` from *"feature-complete (~85–90%)"* to **100% production-ready, real-DB verified, CI-gated, and scalable** — **BEFORE starting `apps/mobile`**.  
> **Decision Context:** `apps/web` (Shop Web Dashboard) is **skipped** (Mobile-first POS + API receipt/Smart QR decode).  
> **Rulebook:** Every fix strictly follows [AGENTS.md](../../AGENTS.md).

---

## 1. Current Verified Gap Summary

| Severity | Gap | Root Cause / Exact Location |
|---|---|---|
| 🔴 **Blocker 1** | Legacy admin pages return `403` after login | `81` guard usages across `11` routers under `apps/api-app/app/modules/admin/` still use `get_current_active_superuser` / `get_current_active_superadmin` (which reject `token_type="admin"`!) |
| 🔴 **Blocker 2** | `admin-web` login ignores `payload.admin` | `apps/admin-web/src/features/auth/hooks/useAdminLogin.ts` expects `payload.user`, while isolated `POST /api/v1/admin/auth/login` returns `payload.admin` |
| 🔴 **Blocker 3** | Broken `/categories` routes in `admin-web` | `apps/admin-web` still calls deleted `/admin/categories` & `/admin/categories/tree` → `404` |
| 🔴 **Blocker 4** | Zero real-PostgreSQL E2E tests for Steps 1–10 | All `10` `test_step*.py` suites use `AsyncMock`; real SQL constraints, `FOR UPDATE` row locks, and concurrent checkouts not yet proven on `bahihisab_new_db` |
| 🟡 **Gap 5** | Subscription quota guard not wired into billing | `ensure_quota_available("monthly_bills_limit")` exists in `subscriptions/guards.py` but isn't called inside `invoices/services.py` |
| 🟡 **Gap 6** | Background worker tasks unregistered | `apps/worker-app/worker_app/registry.py` lacks `outbox.dispatch`, `subscription.sweep_expired`, and `ocr.extract_purchase` (OCR currently runs sync inside HTTP request!) |
| 🟡 **Gap 7** | `QR_ENCRYPTION_KEY` prod guard missing | `apps/api-app/app/core/config.py` & `scripts/preflight_release.py` don't block default dev `QR_ENCRYPTION_KEY` when `ENVIRONMENT=production` |
| 🟡 **Gap 8** | Missing `Idempotency-Key` on subscription checkout | `POST /api/v1/subscriptions/checkout` should reject/dedupe duplicate order creation under retries |
| 🟡 **Gap 9** | `admin-web` UI polish & Plans Matrix editor | `Sidebar.tsx` (`dark:bg-[#18181b]`, `w-[290px]`, `text-[10px]`), `Header.tsx` (`text-[10px]`), and BahiHisab Plans/Prices/Feature Flags matrix editor |
| 🟡 **Gap 10** | No CI/CD, load test, or backup restore drill | `.github/workflows/` does not exist; `alembic check`, `pyright`, k6 latency budgets & PITR restore drill pending |

---

## 2. Execution Flow

```mermaid
flowchart TD
    PA["Pack A: Unify Isolated Admin Auth + admin-web Login"] --> PB["Pack B: Remove Broken /categories + UI Token Cleanup"]
    PB --> PC["Pack C: Production Wiring (Quotas, Worker Tasks, Secrets, Idempotency)"]
    PC --> PD["Pack D: Real PostgreSQL E2E & Concurrency Test Suite"]
    PD --> PE["Pack E: Admin Plans/Prices Matrix + Real B2B Receipt Check"]
    PE --> PF["Pack F: CI/CD Pipeline, Observability, Load Test & Restore Drill"]
    PF --> GO["GO LIVE GATE: Ready to Build apps/mobile"]
```

---

## 3. Step-by-Step Hardening Packs

### Pack A — Unify Isolated Admin Auth (`admin_users`) End-to-End 🔴

**Goal:** Every single `/api/v1/admin/*` route authenticates strictly against `admin_users` (`token_type="admin"`), and `apps/admin-web` logs in and navigates every dashboard page seamlessly with zero `403`s.

**Files to Update:**
- Backend (`apps/api-app/app/modules/admin/*/router.py` — `11` routers):
  - `analytics`, `app_version`, `audit_logs`, `blogs`, `contacts`, `dashboard`, `notifications`, `settings`, `subscriptions`, `system`, `users`
  - Replace `get_current_active_superuser` / `get_current_active_superadmin` / `get_sensitive_superadmin` with:
    - `auth_deps.get_current_admin_user` / `auth_deps.require_admin_permission("<perm>")`
    - Add `get_sensitive_admin_user` helper in `apps/api-app/app/core/auth_deps.py` (combines `get_current_admin_user` + `verify_sensitive_admin_access` + `has_admin_permission(..., "settings_manage")`).
  - Update `admin/settings` profile/password handlers to operate on `AdminUser` (not `User`)!
  - Fix `admin/audit_logs` to query `AdminAuditLog` cleanly (so mutations from `admin/governance` appear in `/audit-logs` too!).
  - Remove `CacheKeys.recalc_lock` leftover from `admin/users/services.py` (use a generic lock key).
- Frontend (`apps/admin-web/`):
  - `src/features/auth/hooks/useAdminLogin.ts` — read `const account = payload?.admin || payload?.user` and normalize `role` cleanly.
  - `src/app/api/auth/[...nextauth]/route.ts` — support `admin` object alongside `user` so NextAuth session refresh works seamlessly.
  - `src/features/auth/hooks/useAdminLogout.ts` — call `/admin/auth/logout` cleanly with `token_type="admin"`.

**Test Cases (`apps/api-app/tests/test_pack_a_admin_unification.py`):**
- `test_all_admin_routes_reject_shop_user_token_403` (loops dynamically over EVERY `/api/v1/admin/*` route except `/admin/auth/login`!).
- `test_all_admin_routes_accept_valid_admin_token_or_check_rbac` (verifies zero remaining references to `get_current_active_superuser` inside `app/modules/admin/`!).
- `test_admin_settings_password_change_updates_admin_users_not_users`.
- `test_admin_web_login_hook_parses_admin_payload` (`tsc --noEmit` + `next build` green).

**Exit Gate:** Zero legacy `get_current_active_super*` inside `apps/api-app/app/modules/admin/`; real browser/curl smoke login against `admin@bahihisab.com` loads Dashboard, Shops, Operations, Users, Audit Logs with `200 OK`.

---

### Pack B — Remove Broken `/categories` 404s & Admin-Web UI Rule Cleanup 🔴

**Goal:** Zero `404` routes in `admin-web` navigation and 100% compliance with Rules UI-1, UI-2, UI-3 across layout shell.

**Files to Update:**
- Delete `apps/admin-web/src/features/categories/` & `apps/admin-web/src/app/(dashboard)/categories/`.
- Remove `/categories` links/search mentions from `Sidebar.tsx`, `Header.tsx`, `DashboardScreen.tsx`, `constants/queryKeys.ts`.
- Leave `blogs` category references intact (those hit `/admin/blogs/categories`, which IS mounted!).
- Clean `Sidebar.tsx` & `Header.tsx` UI violations:
  - `dark:bg-[#18181b]` → `dark:bg-card`
  - `w-[290px] sm:w-[320px]` → `w-72 sm:w-80`
  - `text-[10px]` → `text-xs`
- Add `Global Categories` tab/link pointing to `/operations` (`Global Catalog` — BahiHisab's actual master barcode catalog!).

**Test Cases / Checks:**
- `grep -rn "/admin/categories" apps/admin-web/src/` → `0` hits.
- `grep -rnE "#[0-9a-fA-F]{3,8}|\[[0-9]+px\]" apps/admin-web/src/components/layout/` → `0` hits.
- `pnpm --filter @repo/admin-web exec tsc --noEmit` + `pnpm --filter @repo/admin-web run build` → `0` errors.

**Exit Gate:** Every single sidebar link in `admin-web` resolves to a live, backed route (`0` 404s).

---

### Pack C — Production Wiring (Quotas, Async Worker Tasks, Secret Guards & Idempotency) 🟡

**Goal:** Close every runtime gap between development convenience and production safety.

**Changes:**
1. **Wire `monthly_bills_limit` quota guard in `invoices/services.py`:**
   - Call `await ensure_quota_available(db, shop_id, "monthly_bills_limit")` BEFORE creating a new invoice (skip on duplicate `client_sync_id` replay!).
   - Invalidate `CacheKeys.shop_usage` / counter properly; allow opting out only in internal migrations.
2. **Register BahiHisab Async Worker Tasks (`apps/worker-app/worker_app/registry.py`):**
   - `outbox.dispatch` → invokes `dispatch_pending_outbox()`
   - `subscription.sweep_expired` → invokes `subscription_service.sweep_expired_subscriptions()`
   - `ocr.extract_purchase` → processes `purchases` row (`processing` → `extracted` / `failed`) via `core_services.ocr.get_ocr_provider()`
   - Add optional `?async=true` (or background enqueue mode) on `POST /api/v1/purchases/ocr` using existing task dispatcher so slow Vision LLM calls never tie up API workers!
3. **Production Secret & Config Guards (`config.py` + `scripts/preflight_release.py`):**
   - Add `DEV_QR_ENCRYPTION_KEY_PLACEHOLDER = "dev-qr-encryption-key-change-in-production-32b"` to `core_db/constants.py` (`UNSAFE_SECRET_VALUES`).
   - Fail-closed in `ENVIRONMENT=production` (when `STRICT_PRODUCTION_CHECKS=True`) if:
     - `QR_ENCRYPTION_KEY` is unsafe or `< 32` chars
     - `PAYMENT_PROVIDER == "razorpay"` without `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
     - `PAYMENT_PROVIDER == "cashfree"` without `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`
     - `OCR_PROVIDER == "openai"` without `OPENAI_API_KEY`
4. **Enforce `Idempotency-Key` on `POST /api/v1/subscriptions/checkout`:**
   - Reuse existing `apps/api-app/app/modules/idempotency/` helper so double-taps never create 2 gateway orders!
5. **Security & Pool Hardening Verification:**
   - Confirm `DB_POOL_SIZE`, `DB_MAX_OVERFLOW`, `DEFAULT_STATEMENT_TIMEOUT_MS`, `DEFAULT_IDLE_IN_TRANSACTION_TIMEOUT_MS` tuned for Cloud Run/container concurrency.
   - Verify `RequestId`, `SecurityHeaders`, CORS origins (reject `*` warning in prod!), and rate limits on `/auth/otp/*`, `/invoices/qr/*`, `/purchases/ocr`, `/subscriptions/webhook/*`.

**Test Cases (`apps/api-app/tests/test_pack_c_production_wiring.py`):**
- `test_invoice_blocked_when_monthly_bills_quota_exhausted_403`.
- `test_duplicate_client_sync_id_still_returns_existing_invoice_even_at_quota`.
- `test_worker_registry_contains_outbox_sweep_and_ocr_tasks`.
- `test_prod_config_rejects_default_qr_encryption_key_and_missing_razorpay_secrets`.
- `test_checkout_idempotency_key_prevents_duplicate_orders`.

**Exit Gate:** `preflight_release.py` passes with **0 blockers** under a valid prod env fixture; all new tests green.

---

### Pack D — Real PostgreSQL E2E, Constraint & Concurrency Test Suite 🔴

**Goal:** Prove every SQL constraint, partial index, enum `CHECK`, `SELECT ... FOR UPDATE` lock, rollback, and multi-tenant BOLA boundary against **real local PostgreSQL (`bahihisab_new_db`)**!

**Files to Create:**
- `apps/api-app/tests/integration/conftest.py` — isolated transactional test fixture against `bahihisab_new_db` (rolls back or cleans synthetic test shops after every test!).
- `apps/api-app/tests/integration/test_real_db_e2e_flow.py`:
  1. Full shop lifecycle: `OTP user → create shop (kirana) → add cashier → create product w/ batch → barcode lookup → create invoice w/ FEFO → cancel invoice → log waste (theft) → reports summary + GST slab reconciliation → offline sync push/pull → purchase manual + confirm → admin plan override + audit log`.
  2. Assert `products.stock_qty == SUM(stock_movements.qty_change)` after every single step!
- `apps/api-app/tests/integration/test_real_db_concurrency_and_bola.py`:
  1. **10 concurrent checkouts** (`asyncio.gather`) → 10 distinct consecutive `invoice_number`s (`00001`..`00010`), exact stock deducted **10x** (zero lost updates!).
  2. **5 concurrent replays** of identical `client_sync_id` → **1 invoice row**, **1 stock movement**.
  3. **Cross-tenant BOLA matrix:** Shop A JWT trying Shop B UUIDs across `shops`, `products`, `batches`, `invoices`, `waste_logs`, `purchases`, `reports`, `sync` → **100% `403`/`404`**.
  4. **Lowercase enum `CHECK` constraints:** verify every enum value in `ShopRole`, `BusinessType`, `PaymentMode`, `PaymentStatus`, `WasteReason`, `OcrStatus`, `IntegrationOutboxStatus`, `OutboxTarget`, `AdminRole` persists cleanly in real PostgreSQL!
- Run `cd packages/db && uv run alembic check` (confirms **zero unmigrated model drift**!).

**Exit Gate:** 100% real-DB integration + concurrency + BOLA suite green; `alembic check` returns `No new upgrade operations detected`.

---

### Pack E — Admin Plans/Prices/Feature Matrix UI & Receipt Polish 🟡

**Goal:** Super Admin can manage BahiHisab's SaaS plans, `0/1/3/6/9/12`M prices, and feature flags from `admin-web` without touching SQL!

**Changes:**
- Backend (`apps/api-app/app/modules/admin/governance/`):
  - `GET /plans-matrix`, `PATCH /plan-prices/{price_id}`, `PATCH /plan-features/{plan_feature_id}` (invalidates Redis `CacheKeys.shop_active_plan` pattern/version key + writes `AdminAuditLog`!).
- Frontend (`apps/admin-web/src/features/governance/components/PlansMatrixPanel.tsx`):
  - Reuses `@repo/ui` + `formatINR` + `tabular-nums`, inline price/limit edit dialog, added as `"Plans & Matrix"` tab inside `GovernanceConsoleScreen`.
- Optional B2B GST PDF export endpoint check (keep HTML print receipt default for thermal 58mm/80mm Bluetooth speed).
- Clean remaining `6` pre-existing pytest warnings (`HTTP_422_UNPROCESSABLE_CONTENT`, unawaited `AsyncMock` `db.add` warning, Pydantic enum serializer warning).

**Exit Gate:** `admin-web` `tsc` + `lint` + `build` green; `0` warnings from new/updated tests; plan edits immediately reflect in `GET /api/v1/subscriptions/plans`.

---

### Pack F — CI/CD Pipeline, Observability, Load Test & Backup/Restore Drill 🟡

**Goal:** Automated merge gates, container verification, latency proof, and disaster-recovery confidence before launch.

**Changes:**
1. **GitHub Actions CI (`.github/workflows/ci.yml`):**
   - **Backend job** (with PostgreSQL 16 + Redis 7 service containers):
     - `uv lock --check`
     - `uv sync --frozen --all-packages`
     - `uv run alembic upgrade head && uv run alembic check`
     - `uv run python -m compileall -q apps/api-app/app apps/worker-app/worker_app packages/*/src`
     - `uv run pytest -q` (both unit + real-DB integration tests!)
   - **Frontend job:**
     - `pnpm install --frozen-lockfile`
     - `pnpm --filter @repo/admin-web exec tsc --noEmit`
     - `pnpm --filter @repo/admin-web run build`
   - **Security/Hygiene job:** `pip-audit` / `pnpm audit --audit-level=high` + UI rule grep gate on new files.
2. **Docker Smoke Verification:** Build `Dockerfile.api`, `Dockerfile.worker`, `Dockerfile.admin` cleanly.
3. **Observability & Alerting Spec:** Document Prometheus alert thresholds (5xx `> 1%`, checkout p95 `> 500ms`, OCR failure `> 10%`, outbox lag `> 10 min`, DB pool `> 80%`, webhook failure `> 0`).
4. **Load Smoke Test:** Run concurrent barcode lookup + checkout benchmark (`p95 < 150ms` checkout, `< 15ms` cached barcode).
5. **Backup & Restore Drill:** `pg_dump bahihisab_new_db` → restore into scratch DB → row counts & ledger invariant match 100%.

**Exit Gate (GO-LIVE SIGN-OFF FOR `apps/mobile`):**
- All **Pack A → Pack F** checkboxes ✅
- Zero `403`/`404` across `admin-web`
- Real-DB E2E + concurrency + BOLA suite 100% green
- `alembic check` clean + `ci.yml` ready + `preflight_release.py` **0 blockers**

---

## 4. Progress Tracker

| Pack | Scope | Status |
|---|---|---|
| **Pack A** | Unify isolated `admin_users` auth across all 11 admin routers + `admin-web` login/NextAuth | ✅ Done |
| **Pack B** | Remove broken `/categories` 404s + clean `Sidebar.tsx` / `Header.tsx` UI rule violations | ✅ Done |
| **Pack C** | Wire `monthly_bills_limit` quota, worker tasks (`outbox`, `sweep`, `ocr`), `QR_ENCRYPTION_KEY` guard & checkout idempotency | ✅ Done |
| **Pack D** | Real PostgreSQL (`bahihisab_new_db`) E2E, `FOR UPDATE` concurrency, BOLA matrix & `alembic check` | ✅ Done |
| **Pack E** | Admin Plans/Prices/Feature Flags matrix API + UI + clear remaining test warnings | ✅ Done |
| **Pack F** | GitHub Actions CI, Docker build check, load benchmark & backup/restore drill | ✅ Done |
