# BahiHisab — Step-by-Step Execution, Testing & Production-Readiness Plan

> **Purpose:** Single actionable engineering playbook to build, test, harden, and ship **BahiHisab** (`bahihisab.com` / `admin.bahihisab.com`) step by step — with **zero shortcuts**, **automated test cases at every step**, and **future-proof, brand-agnostic architecture**.  
> **Rulebook:** Every step MUST comply with [AGENTS.md](../../AGENTS.md) (Rules 0–3, UI-1–UI-4, DB-1–DB-6).  
> **Related Docs:** [README.md](./README.md) • [PRD.md](./PRD.md) • [FEATURES.md](./FEATURES.md) • [DATABASE_AND_ARCHITECTURE.md](./DATABASE_AND_ARCHITECTURE.md) • [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) • [UI_UX_SPEC.md](./UI_UX_SPEC.md)

---

## 1. Current Verified Baseline (Already Complete ✅)

| Area | Status | Verified Output |
|---|---|---|
| **Brand-Agnostic Monorepo Base** | ✅ Done | Internal packages renamed to `core_common`, `core_db`, `core_services`, `api-app`, `worker-app`, `@repo/*`; dynamic branding in `brand.py` & `brand.ts` (`BahiHisab`) |
| **Shared Pure Helpers (`core_common`)** | ✅ Done | `money.py` (`to_decimal`, `quantize_money`, `quantize_qty`, `calculate_line_totals`, `calculate_effective_monthly`), `business_types.py`, `permissions.py`, `smart_qr.py`, `brand.py` |
| **Database Models & Clean Migration** | ✅ Done | 23 BahiHisab models created across `shop.py`, `product.py`, `invoice.py`, `purchase.py`, `subscription.py`, `integration.py`, `admin_user.py`; baseline migration `b317e1f4e088` applied to fresh local DB `bahihisab_new_db` (47 tables) |
| **Master Idempotent Seeder** | ✅ Done | `apps/api-app/seeds/seed_bahihisab_base.py` seeds 4 plans, 16 `plan_prices`, 7 `features`, 28 `plan_features`, 5 `business_type_templates`, default categories, isolated `admin_users` |
| **Service Provider Interfaces (`core_services`)** | ✅ Done | Storage, Email, SMS, Push, AI, Cache/Locks, Tasks, Turnstile, and `ocr/base.py` (`BillOCRInterface`) ready |
| **Local Tooling & Automated Baseline** | ✅ Done | Clean `.venv` via `uv sync --all-packages`, `pnpm install --frozen-lockfile`, `uv run pytest`: **`154` (api-app) + `13` (common) + `9` (db) = `176` passing**; `tsc --noEmit`: **`0` errors** across `@repo/shared`, `@repo/types`, `@repo/ui`, `@repo/admin-web` |

---

## 2. Golden Execution Rules (Apply to Every Single Step)

1. **No Step Skipped Without Passing Its Exit Gate:** Write code → write unit + integration + security/edge tests → run tests & typecheck → confirm **0 failures** → commit → move to next step.
2. **Test Pyramid per Feature:**
   - **Unit tests** (pure math, permissions, QR, state transitions — `< 10ms` each)
   - **Service/DB integration tests** (real async SQLAlchemy transactions, constraints, `CHECK` enums, `UNIQUE` idempotency, atomic rollback on mid-way failure)
   - **API / Security tests** (JWT auth, `shop_id` BOLA isolation, RBAC permission denials, rate limits, `ManagedException` error codes, i18n)
   - **UI / Build tests** (`tsc --noEmit`, semantic theme classes only, no arbitrary `p-[20px]`/`text-[11px]`, `tabular-nums` on numbers, production build)
3. **Zero Hardcoding & Zero Duplication:**
   - Financial/qty/GST/discount/margin math → ONLY in `packages/common/src/core_common/money.py` (backend) and `packages/shared/src/utils/` (frontend).
   - External vendors (Razorpay/Cashfree, Vision OCR, MSG91, S3/R2, FCM, Brevo) → ONLY in `packages/services/src/core_services/` via `base.py` → `<provider>.py` → `factory.py`.
   - Every stock change (`sale`, `purchase`, `waste`, `adjustment`, `return`) → ONLY through **one** atomic `StockLedgerService` writing `stock_movements`.
   - Every cross-system event (`invoice.created`, `purchase.confirmed`, `waste.logged`) → written to `integration_outbox` **inside the same DB transaction**.
4. **Strict Git Hygiene:** One logical commit per step on feature branch (e.g., `feat/step-01-auth-and-tenancy`), PR-ready diff, no dead code or secrets.

---

## 3. End-to-End Execution Flow

```mermaid
flowchart TD
    S0["Step 0: Hygiene & Shared Foundations"] --> S1["Step 1: Auth (Mobile OTP) + Admin Auth + Tenancy"]
    S1 --> S2["Step 2: Shops, Vertical Templates & Team RBAC"]
    S2 --> S3["Step 3: Products, Barcode Cache & Atomic Stock Ledger"]
    S3 --> S4["Step 4: Invoices, Smart QR v1.0, UPI & PDF"]
    S4 --> S5["Step 5: Offline Delta Sync (Push / Pull)"]
    S4 --> S6["Step 6: Alerts, Waste Logs & Billing Reports"]
    S2 --> S7["Step 7: Subscriptions, Payment Provider & Guards"]
    S3 --> S8["Step 8: Purchase Bill OCR Pipeline (Phase 2)"]
    S5 --> S9["Step 9: Outbox Worker & ERP/BahiPen Sync (Phase 3)"]
    S7 --> S10["Step 10: Super Admin APIs + admin-web Portal"]
    S8 --> S10
    S9 --> S10
    S6 --> S11["Step 11: Shop Web Dashboard + Public QR Page"]
    S5 --> S12["Step 12: Mobile App (Expo + WatermelonDB + POS)"]
    S10 --> S13["Step 13: Security, Concurrency & Load Test Suite"]
    S11 --> S13
    S12 --> S13
    S13 --> S14["Step 14: CI/CD, Observability, Backups & Launch"]
```

---

## 4. Detailed Step-by-Step Build & Testing Plan

---

### Step 0 — Final Repo Hygiene, Decisions Lock & Shared Utilities

**Goal:** Clear the last legacy BahiPen code fragments and lock shared helper contracts before writing new APIs.

**What to Do:**
1. **Clean leftover dead imports** in kept backend files:
   - `apps/api-app/app/modules/activity_logs/repository.py` (remove lazy `Transaction`, `TransactionPayer` refs)
   - `apps/api-app/app/modules/admin/system/services.py` (remove `Group`, `Transaction`, `TransactionType` refs)
   - `apps/api-app/app/modules/attachments/services.py` (replace `Group`/`Organization`/`Transaction` checks with `Shop`/`ShopMember`)
   - `apps/api-app/app/modules/users/repository.py` & `users/services.py` (remove `Group`/`GroupDebt`/`export_user_transactions_csv`)
   - `apps/worker-app/worker_app/tasks/general_tasks.py` (remove dead aliases)
   - `apps/api-app/data/{categories,category_name_updates}.json` (keep only if referenced by `seed_bahihisab_base.py`, else delete)
   - `apps/admin-web/src/features/categories/` & `apps/admin-web/src/app/(dashboard)/categories/` (remove or wire cleanly to product categories API)
   - Stale cache keys in `packages/services/src/core_services/cache/keys.py` (drop old group/friend keys)
2. **Add shared pure helpers (prevent inline duplication later):**
   - `packages/common/src/core_common/upi.py` — pure `build_upi_uri(upi_id, payee_name, amount, note, tr_ref)` + validation
   - `packages/common/src/core_common/money.py` — add `calculate_waste_loss(qty, purchase_price)`, `calculate_line_margin(selling_price, purchase_price, qty)`, `calculate_invoice_summary(lines, bill_discount_amount)`
   - `packages/shared/src/utils/currency.ts` — Indian currency formatter (`₹12,450.00`), qty formatter, `buildUpiUri()`
   - `packages/services/src/core_services/payments/` — abstract `PaymentGatewayInterface` (`base.py`), `ManualPaymentGateway`, `RazorpayPaymentGateway` (stub/adapter), `CashfreePaymentGateway` (stub/adapter), `factory.py`
3. **Lock the 5 Open Decisions** from [README.md](./README.md):
   - Design tokens (`Roboto` + `#07382D` / `#00AF66` / `#A3E635` in `theme.css`)
   - Dedicated DB (`bahihisab_new_db` → prod `bahihisab_prod`)
   - Primary mobile auth = 4-digit/6-digit OTP via MSG91 (configurable length via `constants.py`)
   - QR AES-256-GCM key via Secret Manager (`QR_ENCRYPTION_KEY`) + key-version header for rotation
   - Final INR prices for `free`, `starter`, `pro`, `enterprise` (`0/1/3/6/9/12` months)
4. **Update `test_idempotency.py` / `test_auth_cache.py` / `test_refresh_token_grace.py`** to eliminate deprecation/unawaited-mock warnings (keeps test signal spotless).

**Test Cases to Write (`packages/common/tests/` & `apps/api-app/tests/`):**
- `test_upi_uri_builder`: standard UPI URI, special chars escaped, zero/negative amount rejected, invalid UPI handle rejected.
- `test_money_invoice_summary`: inclusive vs exclusive GST, multi-slab GST (0/5/12/18/28%), bill-level discount capping, rounding to `0.01`, `0.500 kg` loose qty, zero-qty error.
- `test_money_waste_and_margin`: negative margin (selling below buy price), zero cost price, exact `Decimal` (no `0.30000000000000004`).
- `test_payment_factory`: returns `manual` / `razorpay` / `cashfree` from config flag; unknown provider raises `ServiceError`.
- `test_no_legacy_imports`: smoke import of every module in `apps/api-app/app/modules/`.

**Commands & Exit Gate:**
```bash
cd packages/common && uv run pytest -q
cd apps/api-app && uv run python -m compileall -q app && uv run pytest -q
pnpm --filter @repo/shared exec tsc --noEmit
pnpm --filter @repo/admin-web exec tsc --noEmit
```
✅ **Done when:** 0 dead legacy imports, 0 warnings from new helpers, all unit + existing tests green, decisions documented.

---

### Step 1 — Auth (Mobile OTP), Isolated Admin Auth & Multi-Tenant Context

**Goal:** Bulletproof identity layer separating **Shop Users (`users`)** from **Super Admins (`admin_users`)**, issuing verified `shop_id` + `role` JWT context.

**Files / Modules:**
- `apps/api-app/app/modules/auth/` & `otp/` — mobile OTP send/verify (`POST /api/v1/auth/otp/send`, `POST /api/v1/auth/otp/verify`), refresh rotation with reuse detection, logout, device session tracking
- `apps/api-app/app/modules/admin/auth/` — isolated login/refresh/logout strictly against `admin_users` (never `users`)
- `apps/api-app/app/core/auth_deps.py` — add reusable FastAPI dependencies:
  - `get_current_shop_context()` → verifies JWT `user_id` + `shop_id`, confirms active `ShopMember` row (Redis-cached via `CacheKeys`), returns `ShopContext(user_id, shop_id, role, permissions)`
  - `require_shop_permission(perm: str)` → delegates ONLY to `core_common.permissions.resolve_shop_permissions()`
  - `require_admin_permission(perm: str)` → delegates ONLY to `core_common.permissions.has_admin_permission()`
- Update `apps/api-app/app/core/config.py` — add `QR_ENCRYPTION_KEY`, `OTP_LENGTH`, `PAYMENT_PROVIDER`, `RAZORPAY_*`, `CASHFREE_*`, `OCR_PROVIDER`

**Security Rules:**
- Auth OTPs sent **synchronously** inside HTTP request (caller immediately gets delivery/fallback status).
- Brute-force protection via `CacheManager` + `CacheKeys.login_attempts` (OTP send cooldown, verify max attempts lockout).
- Bcrypt hashing ONLY async (`verify_password_async` / `hash_password_async`).
- Admin JWT audience/claim (`token_type="admin"`) rejected on shop endpoints and vice-versa!

**Test Cases (`apps/api-app/tests/test_shop_auth_and_tenancy.py`):**
- `test_otp_send_valid_mobile` & cooldown enforcement (`429`).
- `test_otp_verify_creates_new_user_with_no_shop` (`shop_id=None`, onboarding flag `needs_shop_setup=True`).
- `test_otp_verify_existing_user_with_single_shop` (issues JWT containing `shop_id` + `role`).
- `test_otp_verify_wrong_code_locks_after_max_attempts`.
- `test_otp_verify_expired_code_rejected`.
- `test_shop_token_rejected_on_admin_endpoint` (`401`/`403`).
- `test_admin_token_rejected_on_shop_endpoint` (`401`/`403`).
- `test_removed_shop_member_immediately_denied` (cache invalidated on membership removal).
- `test_refresh_token_rotation_and_replay_detection`.
- `test_switch_active_shop_rejects_unaffiliated_shop_id` (BOLA check!).

**Exit Gate:** 100% passing auth & tenancy tests; `CacheKeys` verified for lockout + membership invalidation.

---

### Step 2 — Shops Onboarding, Vertical Templates & Team RBAC

**Goal:** Shopkeeper creates their shop in `< 2 minutes`, picks a vertical (`kirana`/`medical`/`garments`/`hardware`/`general`), gets auto-populated `modules_config_json` & default `free` subscription, and can manage staff roles.

**Files / Modules:**
- `apps/api-app/app/modules/shops/` (`router.py`, `schemas.py`, `services.py`, `repository.py`, `messages.py`):
  - `POST /api/v1/shops` (creates `Shop`, owner `ShopMember(role='owner')`, initial `ShopSubscription(free)`, re-issues JWT with `shop_id`, invalidates cache)
  - `GET /api/v1/shops/me`, `PATCH /api/v1/shops/me` (profile, GSTIN, UPI ID, invoice prefix)
  - `PATCH /api/v1/shops/me/modules` (vertical template toggles from `core_common.business_types`)
  - `PATCH /api/v1/shops/me/invoice-config` (template 58mm/80mm/A4/Minimal, logo, footer, toggles)
  - `GET/POST/PATCH/DELETE /api/v1/shops/me/members` (team CRUD enforcing `max_team_members` + permission overrides)
  - `GET /api/v1/shops/business-types` (returns templates from `business_types.py` / `platform_configs`)

**Test Cases (`apps/api-app/tests/test_shops_and_rbac.py`):**
- `test_create_shop_creates_owner_member_and_free_subscription_atomically`.
- `test_create_shop_loads_correct_vertical_modules` (parametrized across all 5 business types: `kirana`, `medical`, `garments`, `hardware`, `general`).
- `test_invalid_gstin_and_upi_id_rejected` (`422`).
- `test_update_invoice_config_persists_and_bumps_version_number`.
- `test_team_invite_enforces_plan_member_limit` (`403 UPGRADE_REQUIRED`).
- `test_cannot_remove_or_demote_last_owner`.
- `test_rbac_matrix_all_5_roles` (parametrized: `owner`, `manager`, `cashier`, `inventory_staff`, `accountant` × key actions + custom `permissions_json` override).
- `test_cross_tenant_shop_read_update_blocked` (Shop A cannot touch Shop B's members or settings).

**Exit Gate:** Full 5-role RBAC matrix green; atomic shop creation verified (if sub creation fails, shop rolls back).

---

### Step 3 — Products, Global Barcode Lookup, Batches & Atomic Stock Ledger

**Goal:** Sub-5ms barcode scanning, flexible vertical metadata (`JSONB`), batch/expiry tracking, Excel/CSV bulk import, and a **single atomic Stock Ledger service**.

**Files / Modules:**
- `apps/api-app/app/modules/inventory/` — **core shared internal service** `StockLedgerService`:
  - `apply_movement(db, shop_id, product_id, batch_id, movement_type, qty_change, reference_id, created_by)`
  - Updates `products.stock_qty`, optional `product_batches.qty_available` (with row-level `SELECT ... FOR UPDATE` lock to prevent race conditions!), inserts immutable `stock_movements` row — **NEVER called in a loop with flush/commit inside; supports batching!**
- `apps/api-app/app/modules/products/`:
  - `GET /api/v1/products` (cursor pagination, search by name/SKU/barcode, filter active/category/low-stock)
  - `POST /api/v1/products`, `GET/PATCH/DELETE /api/v1/products/{id}` (soft delete, `version_number` bump, Redis barcode cache invalidation)
  - `GET /api/v1/products/barcode/{code}` (1. check Shop Redis cache → 2. DB `idx_products_shop_barcode` → 3. fallback suggestion from approved `global_products` catalog!)
  - `POST /api/v1/products/{id}/adjust-stock` (manual adjustment with mandatory reason → `StockLedgerService`)
  - `GET/POST /api/v1/products/{id}/batches` (add/view batches with `batch_number`, `expiry_date`, `mrp`, `qty_available`)
  - `GET /api/v1/products/{id}/movements` (immutable ledger history)
  - `POST /api/v1/products/import` (reuses `background_jobs` + streaming CSV/XLSX parser → validates rows, returns row-level error report, bulk-inserts cleanly)
- `apps/api-app/app/jobs/product_import_job.py` + register in `worker-app`

**Test Cases (`apps/api-app/tests/test_products_and_stock_ledger.py`):**
- `test_create_product_with_opening_stock_logs_stock_movement`.
- `test_decimal_qty_support` (`0.500 kg`, `1.250 ltr`, no float drift).
- `test_barcode_lookup_cache_hit_miss_and_invalidation_on_update_delete`.
- `test_barcode_lookup_falls_back_to_global_catalog_suggestion` (does NOT leak other shops' private products!).
- `test_duplicate_barcode_in_same_shop_rejected_allowed_across_shops`.
- `test_soft_deleted_product_barcode_can_be_recreated`.
- `test_concurrent_stock_adjustments_no_lost_update` (`asyncio.gather` race test with PostgreSQL row lock).
- `test_stock_ledger_immutability` (no update/delete endpoint; `stock_qty == SUM(stock_movements.qty_change)` invariant holds!).
- `test_bulk_import_csv_xlsx_mixed_valid_invalid_rows` (valid rows imported, bad rows reported cleanly, idempotent re-upload).
- `test_vertical_metadata_json_accepted_per_business_type` (medical `schedule_type`, garments `size`/`color`, hardware `brand`/`dimensions`).
- `test_tenant_isolation_products_batches_movements`.

**Exit Gate:** Invariant `products.stock_qty == SUM(stock_movements.qty_change)` holds across every test including concurrent updates; bulk import handles 1,000 rows cleanly without N+1 flushes.

---

### Step 4 — Billing / Invoices, Smart JSON QR v1.0, UPI & PDF

**Goal:** `< 30s` 5-item checkout with atomic stock deduction, sequential invoice numbers, exact GST/discount math, idempotent `client_sync_id`, encrypted Smart JSON Invoice QR `v1.0`, dynamic UPI URI, outbox event, and receipt PDFs (`58mm`/`80mm`/`A4`).

**Files / Modules:**
- `apps/api-app/app/modules/invoices/`:
  - `POST /api/v1/invoices`:
    - Atomic DB transaction:
      1. Enforce `Idempotency-Key` & `UNIQUE(shop_id, client_sync_id)` (return existing invoice cleanly on retry!)
      2. Enforce `check_limit(shop_id, 'monthly_bills_limit')` (Step 7 stub returns allowed until Step 7 wires full guard)
      3. Lock `shops` row (or atomic `UPDATE ... RETURNING next_invoice_seq`) to assign gap-safe `invoice_number` (`BH-2026-00001`)
      4. Compute every line + bill summary using `core_common.money.calculate_line_totals()` & `calculate_invoice_summary()`
      5. Insert `invoices` + `invoice_items` (supports `product_id=NULL` for loose Quick Add!)
      6. Deduct stock via `StockLedgerService.apply_movement(..., 'sale', -qty)` (FEFO batch selection if `batch_id` omitted and product has batches!)
      7. Build Smart JSON QR `v1.0` via `core_common.smart_qr.build_qr_content()` (`inline_json` for small bills, `hybrid_url` AES-256-GCM for large bills) & insert `invoice_qr_tokens`
      8. Append `invoice.created` event to `integration_outbox`
      9. Increment `shop_usage_counters`
  - `GET /api/v1/invoices` (cursor pagination, date/payment_mode/payment_status/customer search)
  - `GET /api/v1/invoices/{id}` (full invoice + items + UPI URI + QR metadata)
  - `PATCH /api/v1/invoices/{id}/payment-status` (mark Udhar/pending bill paid)
  - `POST /api/v1/invoices/{id}/cancel` (atomic reversal: marks cancelled + writes compensating `return` `stock_movements` + outbox `invoice.cancelled` — **never hard deletes!**)
  - `GET /api/v1/invoices/qr/{short_token}` (public rate-limited decode endpoint; increments `scan_count`; returns safe preview vs encrypted structured JSON)
  - `GET /api/v1/invoices/{id}/pdf?format=58mm|80mm|a4|minimal` (HTML/PDF renderer respecting `shops.invoice_config_json` & `BRAND`)

**Test Cases (`apps/api-app/tests/test_invoices_and_qr.py`):**
- `test_create_invoice_atomic_commit_all_tables` (invoice + items + stock_movements + qr_token + outbox + usage counter).
- `test_create_invoice_rollback_on_failure` (simulated error mid-way leaves 0 orphan invoice/stock/outbox rows!).
- `test_invoice_exact_gst_discount_and_rounding` (0/5/12/18/28%, loose `0.750 kg`, Quick Add `product_id=NULL`, bill discount).
- `test_invoice_duplicate_client_sync_id_idempotent` (returns same invoice, **NO double stock deduction!**).
- `test_invoice_duplicate_idempotency_key_returns_cached_response`.
- `test_concurrent_checkouts_unique_sequential_invoice_numbers` (`asyncio.gather` of 10 simultaneous checkouts → 10 distinct consecutive numbers!).
- `test_fefo_batch_deduction_picks_earliest_expiry_first`.
- `test_cancel_invoice_restores_stock_and_emits_outbox`.
- `test_smart_qr_inline_small_bill_roundtrip` & `test_smart_qr_hybrid_large_bill_aes_encrypt_decrypt`.
- `test_smart_qr_tampered_ciphertext_fails_cleanly` (AES-GCM integrity check!).
- `test_qr_public_endpoint_rate_limited_and_increments_scan_count`.
- `test_invoice_pdf_renders_for_all_4_formats` (`58mm`, `80mm`, `a4`, `minimal`).
- `test_cross_tenant_invoice_access_and_cancel_blocked`.
- `test_negative_qty_and_price_rejected`.

**Exit Gate:** Zero double deductions under retry/concurrency; rollback verified; Smart QR encrypt/decrypt + tamper tests green.

---

### Step 5 — Offline-First Delta Sync Engine

**Goal:** Mobile app works 100% offline in zero-signal shops and syncs reliably with **0 duplicates and deterministic conflict handling**.

**Files / Modules:**
- `apps/api-app/app/modules/sync/`:
  - `POST /api/v1/sync/push` — accepts batch of offline mutations (`products[]`, `invoices[]`, `waste_logs[]`, `stock_adjustments[]`) with `client_sync_id` & `base_version_number`:
    - Per-item status response: `synced` | `duplicate_ignored` | `conflict` (returns server snapshot) | `error` (one bad item never blocks the rest of the batch!)
    - Uses shared `InvoiceService` / `ProductService` / `StockLedgerService` (zero duplicated business logic!)
  - `GET /api/v1/sync/pull?since=<iso_ts>&limit=<n>&cursor=<c>` — returns delta changes (`updated_at > since`, **including soft-deleted rows `is_deleted=True`** so clients purge deleted items locally!) scoped strictly by `shop_id`
  - Returns authoritative `server_time` so client avoids clock-skew bugs.

**Test Cases (`apps/api-app/tests/test_offline_sync.py`):**
- `test_sync_push_new_offline_invoice_and_product_succeeds`.
- `test_sync_push_replay_same_batch_returns_duplicate_ignored_zero_double_stock`.
- `test_sync_push_partial_failure_isolates_bad_record_valid_ones_commit`.
- `test_sync_push_stale_version_number_returns_conflict_with_server_copy`.
- `test_sync_pull_returns_only_changes_after_since_and_includes_soft_deletes`.
- `test_sync_pull_pagination_cursor_returns_all_deltas_with_no_gaps`.
- `test_sync_pull_never_leaks_other_shop_records`.
- `test_sync_uses_server_time_not_skewed_client_clock`.
- `test_sync_push_rejects_oversized_batch_limit`.

**Exit Gate:** 50-record offline batch replay test produces exact 1x stock deduction and 0 duplicates; soft-delete propagation verified.

---

### Step 6 — Inventory Alerts, Waste Logs & Billing Reports

**Goal:** Stop revenue leakage from expired/damaged/out-of-stock goods and give shopkeepers instant clarity on sales, profit, margins, and waste losses.

**Files / Modules:**
- `apps/api-app/app/modules/inventory/router.py`:
  - `GET /api/v1/inventory/alerts?type=low_stock|expiring|out_of_stock&days=30` (uses `idx_products_low_stock` & `idx_batches_expiry`)
- `apps/api-app/app/modules/waste_logs/`:
  - `POST /api/v1/waste-logs` (`expired`, `damaged`, `leaked`, `theft`, `other`) → calculates `loss_amount` via `core_common.money.calculate_waste_loss()`, deducts via `StockLedgerService(..., 'waste', -qty)`, writes `waste.logged` to `integration_outbox`, supports optional `photo_url`
  - `GET /api/v1/waste-logs` (date range, reason filter, total loss aggregate)
- `apps/api-app/app/modules/billing_reports/`:
  - `GET /api/v1/reports/summary?range=today|week|month|custom&from=&to=` (gross sales, net sales, GST collected, bill count, payment mode split, gross profit using `purchase_price_snap`, waste loss, Udhar pending)
  - `GET /api/v1/reports/top-products` & `GET /api/v1/reports/gst-summary` (slab-wise taxable value, CGST/SGST/IGST)
  - `GET /api/v1/reports/export?type=sales|inventory|waste|gst&format=csv|xlsx` (reuses `apps/api-app/app/core/export_utils.py` — UTF-8 BOM CSV for Excel Hindi support!)

**Test Cases (`apps/api-app/tests/test_alerts_waste_reports.py`):**
- `test_alerts_low_stock_out_of_stock_expiring_exact_buckets` (zero-qty batch excluded from expiring).
- `test_waste_log_all_5_reasons_including_theft_atomic_stock_and_outbox`.
- `test_waste_loss_uses_exact_purchase_price_decimal`.
- `test_reports_summary_cancelled_invoices_excluded`.
- `test_reports_profit_uses_historical_purchase_price_snap` (changing product buy price later must NOT alter past report profit!).
- `test_reports_gst_slab_totals_reconcile_with_invoices`.
- `test_export_csv_bom_and_xlsx_valid_and_tenant_isolated`.
- `test_empty_shop_reports_return_zeros_never_500`.

**Exit Gate:** Report totals reconcile to the exact paisa against raw invoice/waste rows; exports open cleanly.

---

### Step 7 — Subscriptions, Pricing Matrix, Coupons, Payments Provider & Guards

**Goal:** Production monetization engine supporting `0/1/3/6/9/12`-month plans, GST invoices, coupons, swappable payment gateways (`razorpay`/`cashfree`/`manual`), webhook verification, cached guards, and auto-expiry fallback (never deleting shop data).

**Files / Modules:**
- `packages/services/src/core_services/payments/` — complete `RazorpayPaymentGateway` (order create + HMAC-SHA256 webhook verify), `CashfreePaymentGateway`, `ManualPaymentGateway`, `factory.py`
- `apps/api-app/app/modules/subscriptions/`:
  - `GET /api/v1/plans` (public active plans + `0/1/3/6/9/12`M prices + features matrix)
  - `POST /api/v1/subscriptions/validate-coupon` (validates active window, `min_duration_months`, `max_uses`, computes discount + GST via `core_common.money`)
  - `POST /api/v1/subscriptions/checkout` (creates pending `subscription_payments` + gateway order; `Idempotency-Key` required!)
  - `POST /api/v1/subscriptions/webhook/{gateway}` (raw-body HMAC signature verification, idempotent on `gateway_payment_id`, activates or **queues** renewal if already on active paid plan, atomic coupon `used_count` increment, invalidates Redis feature cache)
  - `GET /api/v1/subscriptions/me` (active plan, ends_at, feature flags, monthly usage vs limits)
- Reusable guard dependency `require_feature(code)` / `check_limit(code)` (Redis-cached 5–10 min via `CacheKeys`, returns `403` with `code="UPGRADE_REQUIRED"`).
- Background worker job `apps/worker-app/worker_app/tasks/subscription_sweep.py` (marks expired → promotes `queued` renewal → or falls back to `free` tier).

**Test Cases (`apps/api-app/tests/test_subscriptions_and_payments.py`):**
- `test_list_plans_returns_all_durations_and_effective_monthly_matches_money_helper`.
- `test_coupon_validation_expired_exhausted_min_duration_invalid`.
- `test_checkout_idempotent_key_no_duplicate_order`.
- `test_webhook_invalid_signature_rejected_401` (Razorpay & Cashfree).
- `test_webhook_duplicate_delivery_is_idempotent` (no double extension, no double coupon increment!).
- `test_webhook_active_paid_shop_queues_renewal_starting_at_current_ends_at`.
- `test_feature_guard_denies_disabled_feature_and_exhausted_limit_403`.
- `test_feature_guard_unlimited_null_limit_allows_always`.
- `test_expiry_sweep_promotes_queued_plan_or_falls_back_to_free_without_deleting_data`.
- `test_cache_invalidated_immediately_on_plan_upgrade_or_downgrade`.

**Exit Gate:** Forged webhooks rejected; duplicate webhooks idempotent; zero data loss on expiry.

---

### Step 8 — Purchase Bill Photo OCR Pipeline (Phase 2)

**Goal:** Turn a distributor bill photo into pre-filled purchase items, batches, prices, and expiry dates with human-in-the-loop review before committing stock.

**Files / Modules:**
- `packages/services/src/core_services/ocr/`:
  - Implement concrete providers conforming to existing `BillOCRInterface` (`base.py`): `gemini_ocr.py` / `openai_ocr.py` / `groq_ocr.py` + `mock_ocr.py` (for deterministic tests!) + `factory.py` (selected via `Settings.OCR_PROVIDER`)
- `apps/api-app/app/modules/purchases/`:
  - `POST /api/v1/purchases/ocr` (enforces `check_feature('ocr_purchase_scan')` + `check_limit`; inserts `purchases(ocr_status='processing')`, enqueues async task to `worker-app`)
  - `POST /api/v1/purchases` (manual purchase entry fallback)
  - `GET /api/v1/purchases` & `GET /api/v1/purchases/{id}` (polls status + extracted items)
  - `PATCH /api/v1/purchases/{id}` (shopkeeper edits extracted rows, matches/creates product links)
  - `POST /api/v1/purchases/{id}/confirm` (single atomic DB txn: `ocr_status='confirmed'`, inserts `purchase_items`, upserts `product_batches`, calls `StockLedgerService(..., 'purchase', +qty)`, emits `purchase.confirmed` to `integration_outbox`)
- `apps/worker-app/worker_app/tasks/ocr_tasks.py` (downloads image via storage provider → calls OCR factory → validates JSON via Pydantic → saves `ocr_raw_json`, `ocr_provider`, `ocr_confidence_score` → sets `extracted` or `failed` with structured error)

**Test Cases (`apps/api-app/tests/test_purchases_and_ocr.py`):**
- `test_ocr_provider_factory_returns_configured_provider_and_validates_dto`.
- `test_ocr_upload_requires_plan_feature_403_on_free_tier`.
- `test_ocr_worker_success_populates_raw_json_items_and_confidence`.
- `test_ocr_worker_provider_error_sets_status_failed_no_stock_mutation`.
- `test_confirm_purchase_atomic_creates_batches_updates_stock_and_emits_outbox`.
- `test_confirm_purchase_twice_rejected_409_no_double_stock`.
- `test_confirm_purchase_rollback_on_invalid_item_leaves_status_extracted`.
- `test_manual_purchase_flow_works_when_ocr_disabled`.
- `test_cross_tenant_purchase_access_blocked`.

**Exit Gate:** Zero stock mutation until explicit `confirm`; double-confirm impossible; OCR failure never crashes worker.

---

### Step 9 — Transactional Outbox Dispatcher & Ecosystem Sync (Phase 3)

**Goal:** Reliable at-least-once event delivery to **BahiPen**, **Tally**, and **Marg** without blocking checkout/purchase APIs.

**Files / Modules:**
- `apps/worker-app/worker_app/tasks/outbox_dispatcher.py`:
  - Picks pending rows safely using `SELECT ... FOR UPDATE SKIP LOCKED` (multi-worker safe!)
  - Adapter registry in `packages/services/src/core_services/integrations/` (`base.py`, `bahipen.py`, `tally.py`, `marg.py`, `factory.py`)
  - HMAC-signed webhook requests + `X-Event-Id` idempotency header
  - Exponential backoff retry (`1m → 5m → 15m → 1h → 6h`), max retries → `dead_letter` status with last error stored
- `apps/api-app/app/modules/integrations/` (optional Phase 3): BahiPen link consent flow via verified `mobile_number` OTP; Tally/Marg JSON export endpoints.

**Test Cases (`apps/api-app/tests/test_outbox_dispatcher.py`):**
- `test_pending_event_dispatched_and_marked_synced`.
- `test_skip_locked_prevents_duplicate_dispatch_by_concurrent_workers`.
- `test_transient_5xx_schedules_exponential_backoff_retry`.
- `test_max_retries_moves_event_to_dead_letter`.
- `test_hmac_signature_header_matches_payload`.
- `test_outbox_event_survives_api_process_crash_after_commit`.

**Exit Gate:** Multi-worker concurrency safe; DLQ visibility & manual retry verified.

---

### Step 10 — Super Admin APIs + `apps/admin-web` Portal

**Goal:** Complete operational control panel for `admin.bahihisab.com` with strict **immutable `admin_audit_logs`** and **Rules UI-1 to UI-4**.

**Backend (`apps/api-app/app/modules/admin/`):**
- `admin/shops` (list, search, detail, suspend/activate, manual trial/plan override, usage stats)
- `admin/plans` + `plan_prices` + `features` + `plan_features` matrix CRUD (auto-invalidates Redis feature cache!)
- `admin/coupons` CRUD + redemption stats
- `admin/payments` (list, filter, refund note, B2B GST invoice export)
- `admin/global_products` (master barcode catalog + crowd-sourced review queue `approve`/`edit`/`merge`/`reject` + CSV bulk upload)
- `admin/ocr_jobs` (list `processing`/`failed`/`extracted`, side-by-side bill image & JSON debugger, 1-click retry)
- `admin/outbox` (`integration_outbox` monitor, manual retry, purge)
- `admin/settings` (business-type templates, maintenance mode, force update — already partially present!)
- **Mandatory:** Every mutation writes an append-only `AdminAuditLog` row (`old_value_json`, `new_value_json`, `ip_address`).

**Frontend (`apps/admin-web/src/features/`):**
- Reuse `@repo/ui` (`DataTable`, `PageShell`, `StatCard`, `StatusBadge`, `AppSheet`, `AppDialog`, `AppAlertDialog`) and `@repo/shared` (`BRAND_CONFIG`, API client, query hooks).
- **Strict UI Audit:** NO hex colors (`bg-[#...]`), NO arbitrary px (`p-[20px]`, `text-[11px]`), ALWAYS `tabular-nums` on money/KPIs/counts.

**Test Cases:**
- Backend (`apps/api-app/tests/test_admin_governance.py`):
  - Every admin mutation writes `AdminAuditLog` with before/after snapshots.
  - Non-`super_admin` roles denied restricted actions (`403` per `has_admin_permission()`).
  - Global catalog merge updates cleanly without corrupting shop-local products.
  - Admin OCR retry re-enqueues failed job cleanly.
  - Admin outbox manual retry resets DLQ row to pending.
  - Plan price update invalidates cached pricing immediately.
- Frontend:
  - `pnpm --filter @repo/admin-web exec tsc --noEmit` (`0` errors)
  - `pnpm --filter @repo/admin-web run lint`
  - `pnpm --filter @repo/admin-web run build` (clean Next.js production build!)
  - Tailwind token grep check: `0` hardcoded hex classes & `0` arbitrary `p-[..px]` / `text-[..px]` in new screens.

**Exit Gate:** Production Next.js build green, 100% admin mutations audited, RBAC verified.

---

### Step 11 — Shop Web Dashboard (`apps/web`) & Public Smart QR Invoice Page

**Goal:** Desktop workspace for shopkeepers (`bahihisab.com`) + public zero-login Smart QR invoice view (`/i/[short_token]`).

**Scope:**
- Scaffold `apps/web` inside pnpm/Turborepo workspace reusing `@repo/ui`, `@repo/shared`, `@repo/types`!
- Public route: `/i/[short_token]` (SSR/dynamic, clean print-ready invoice view, UPI pay button, download PDF, `robots: noindex` for privacy).
- Authenticated shop routes: OTP Login, Dashboard, Products & Bulk Excel/CSV Import, Purchases (OCR upload & review), Barcode Sticker PDF generator, Invoice Designer (live preview), Reports & Exports, Team & Settings, Subscription & Billing.

**Test Cases:**
- `tsc --noEmit`, `lint`, `build` all green for `@repo/web`.
- Public `/i/[valid_token]` renders invoice without exposing `purchase_price_snap` or internal shop costs!
- Invalid/expired/revoked token renders clean `404` page.
- Responsive check on desktop + tablet + mobile viewport; `tabular-nums` & dark/light theme check.

**Exit Gate:** Production build passes; privacy check confirms zero cost/margin leakage on public QR page.

---

### Step 12 — Mobile App (`apps/mobile` — Expo RN + WatermelonDB + POS)

**Goal:** Fast, one-hand Android-first POS app covering all **16 prototype screens** in [docs/ui/](../ui/) with offline-first SQLite and Bluetooth thermal printing.

**Scope:**
- Initialize `apps/mobile` (Expo + NativeWind + `react-native-vision-camera` + WatermelonDB + `expo-secure-store`), sharing types/utils/brand config from `@repo/types` & `@repo/shared`.
- Shared theme tokens matching `packages/ui/src/styles/theme.css`; all POS touch targets minimum `48px` (`min-h-12`).
- **Phase 1 screens:** `1` (OTP Login), `2` (Vertical Setup), `3` (Home), `4` (Barcode Scanner & Live Cart), `5a` (Quick Add), `6` (Checkout + UPI QR + WhatsApp + PDF), `7` (Smart Add Product), `8` (Inventory Hub), `11` (Reports), `14` (Settings).
- **Phase 2 screens:** `5b` (Purchase Bill Photo Scan & Review), `6` (Smart QR tab), `9` (Alerts), `10` (Waste Entry), `12` (Invoice Designer), `15` (Scan Supplier Invoice QR).
- **Phase 3 screen:** `13` (Team & Multi-Role) + Link with BahiPen flow in `14`.
- Bluetooth ESC/POS thermal print adapter (`58mm`/`80mm`).

**Test Cases:**
- Unit tests (Jest/Vitest): cart calculations match `core_common.money` to the exact paisa, offline queue serialization, sync conflict merge logic.
- Real Android device pilot E2E checklist (low-end 3–4 GB RAM phone):
  - Cold start `< 2s`, barcode scan → cart add `< 300ms`
  - Airplane mode: create 5 bills → kill & reopen app → turn on network → sync completes with **0 duplicates**
  - 5-item checkout `< 30s`
  - Dynamic UPI QR opens PhonePe / GPay / Paytm with exact amount
  - WhatsApp share sends readable receipt + link
  - Bluetooth 58mm/80mm thermal print aligns numbers properly

**Exit Gate:** 3–5 pilot Kirana/stationery shops complete 7-day real billing with 0 data loss and 0 duplicate invoices.

---

### Step 13 — Cross-Cutting Security, Reliability & Performance Test Suite

**Goal:** Prove the system survives adversarial inputs, concurrent load, and real-world failures before touching production traffic.

| Test Category | What Must Pass |
|---|---|
| **BOLA / Tenant Isolation Matrix** | Automated test loops over every shop endpoint attempting Shop A JWT → Shop B UUIDs (`products`, `batches`, `invoices`, `purchases`, `waste_logs`, `members`, `exports`, `sync`) → **100% `403`/`404`** |
| **RBAC Privilege Escalation** | Cashier/inventory/accountant attempting owner-only endpoints (`DELETE`, team edit, invoice config, plan checkout) → **100% `403`** |
| **Decimal & GST Fuzz / Edge Tests** | Boundary values: `0.001 kg`, `9999999.99`, `100%` discount, `0%` GST, `28%` GST, negative values rejected |
| **Concurrency & Idempotency** | Parallel checkouts, parallel stock adjustments, duplicate webhooks, double purchase confirm, replayed offline sync batches → **0 race errors, 0 duplicates** |
| **Crypto & Secrets** | QR AES-GCM tamper test, expired JWT, revoked session, admin/shop token confusion, `test_production_release_guards.py` passing |
| **DPDP & Compliance** | User data export (`GET /users/me/export`) & account soft-delete preserve invoice legal snapshots while anonymizing PII |
| **Performance / Load Test (k6/Locust)** | Barcode lookup cached p95 `< 15ms`, uncached `< 50ms`; checkout p95 `< 150ms`; delta sync 500 records `< 500ms`; zero DB pool exhaustion |

**Exit Gate:** 100% pass rate on security/BOLA/concurrency suite; load targets met on staging DB.

---

### Step 14 — CI/CD, Observability, Backups & Production Launch Readiness

**Goal:** Automated gates, zero-downtime deploys, live alerting, tested disaster recovery, and safe rollout.

**Checklist:**
1. **CI Pipeline (GitHub Actions):**
   - Backend: `compileall`, `pytest` (with real PostgreSQL + Redis service containers!), `pyright`, `uv lock --check`, `alembic check` (no unmigrated model drift!)
   - Frontend: `pnpm install --frozen-lockfile`, `turbo run lint`, `turbo run check-types`, `turbo run build`
   - Secret scanning & dependency audit (`pip-audit` / `pnpm audit`)
2. **Production Infrastructure & Hardening:**
   - Cloud Run / Docker builds verified (`Dockerfile.api`, `Dockerfile.worker`, `Dockerfile.admin`)
   - `STRICT_PRODUCTION_CHECKS=True`, strong `SECRET_KEY`, `INTERNAL_TASK_SECRET`, `QR_ENCRYPTION_KEY`, `DOCS_PASSWORD` overridden (or `DOCS_ENABLED=False` in prod)
   - `python scripts/preflight_release.py` exits `0` with **0 blockers**
   - Redis enabled for rate limiting, OTP lockout, feature cache, distributed locks
   - S3/R2/GCS durable bucket with private ACLs & presigned short-TTL URLs
3. **Zero-Downtime Database Migrations:**
   - Expand-and-contract pattern (add nullable → backfill → add constraint/NOT NULL → drop old column in next release)
   - Automated daily PostgreSQL backups + PITR + **one tested restore drill** into a scratch DB!
4. **Observability & Alerting:**
   - Structured JSON logs with `request_id`, `shop_id`, `user_id` (zero OTP/token/PII logging!)
   - Prometheus metrics + alerts: API 5xx rate `> 1%`, checkout p95 `> 500ms`, OCR failure rate `> 10%`, payment webhook failure `> 0`, `integration_outbox` lag `> 10 min`, DB pool saturation `> 80%`
   - Uptime check on `/api/v1/health` & `/api/v1/ready`
5. **Launch & Rollback Runbook:**
   - Feature flags allow instant disable of OCR / Smart QR / new payment gateway without redeploy
   - Previous container image tag retained for `< 2 min` rollback
   - Play Store staged rollout (`10% → 50% → 100%`), `bahihisab.com` landing page, Privacy/Terms/DPDP docs, Hindi/Hinglish onboarding video & WhatsApp support channel live.

---

## 5. Future-Proofing Architecture Matrix

| Future Requirement | Why Current Design Handles It Without Rewrites |
|---|---|
| **100,000+ Shops** | Every hot query is indexed by `(shop_id, ...)` with partial indexes; read/write DB session split (`get_read_db`/`get_db`); Redis caching + `worker-app` async offloading |
| **Multi-Branch / Chain Stores** | Add `organizations` parent table above `shops` + `organization_id` FK; `shop_members` already supports multi-shop users |
| **Udhar / Customer Khata** | Add `customers` + `udhar_payments` linked to `invoices.customer_id` without modifying existing invoice math |
| **BahiPen / Tally / Marg / GST E-Invoice** | `integration_outbox` transactional event stream + pluggable adapters in `core_services/integrations/` |
| **Swapping Any Vendor** | Provider interface + factory pattern in `core_services/` (Razorpay↔Cashfree, Gemini↔OpenAI↔Groq OCR, S3↔R2↔GCS, Brevo↔SMTP, MSG91↔other SMS) |
| **Launching a New White-Label Brand** | Brand-agnostic `@repo/*` & `core_*` packages; swap only `brand.py`, `brand.ts`, `theme.css`, and `.env` |
| **Internationalization (Hindi/Regional)** | `core_common.i18n` + `ManagedException` error codes + UTF-8 BOM CSV exports |

---

## 6. Master Progress Tracker

| Step | Scope | Tests Written & Passing | Status |
|---|---|---|---|
| **Baseline** | Brand-agnostic base, DB schema (`b317e1f4e088`), seeder, clean `.venv` & `pnpm` | `176` pytest + `0` tsc errors | ✅ Done |
| **Step 0** | Dead import cleanup, shared UPI/money/payment interface, open decisions | `161` api-app + `30` common + `9` db + TS utils tests green | ✅ Done |
| **Step 1** | Mobile OTP auth, isolated admin auth, `ShopContext` tenancy | `173` api-app + `30` common + `9` db green | ✅ Done |
| **Step 2** | Shops onboarding, vertical templates, team RBAC | `189` api-app + `30` common + `9` db green | ✅ Done |
| **Step 3** | Products, barcode cache, batches, bulk import, `StockLedgerService` | `199` api-app + `30` common + `9` db green | ✅ Done |
| **Step 4** | Invoices, atomic checkout, Smart QR `v1.0`, UPI, PDF | `209` api-app + `30` common + `9` db green | ✅ Done |
| **Step 5** | Offline delta sync (`push` / `pull`) | `213` api-app + `30` common + `9` db green | ✅ Done |
| **Step 6** | Alerts, waste logs, billing & GST reports, exports | `221` api-app + `30` common + `9` db green | ✅ Done |
| **Step 7** | Subscriptions, Razorpay/Cashfree provider, coupons, guards, sweep | `225` api-app + `30` common + `9` db green | ✅ Done |
| **Step 8** | Purchase bill OCR pipeline (Phase 2) | `229` api-app + `30` common + `9` db green | ✅ Done |
| **Step 9** | Outbox dispatcher & BahiPen/Tally/Marg adapters (Phase 3) | `232` api-app + `30` common + `9` db green | ✅ Done |
| **Step 10** | Super Admin APIs + `admin-web` portal | `235` api-app + `30` common + `9` db + `admin-web` tsc/lint/build + UI rule audit green | ✅ Done |
| **Step 11** | Shop Web Dashboard (`apps/web`) — *Skipped by decision (Mobile-first + API QR decode)* | N/A | ⏭️ Skipped |
| **Step 12** | Mobile App (`apps/mobile`) — 16 screens, offline POS, ESC/POS | Unit + real Android pilot E2E | ⬜ Pending |
| **Step 13** | Cross-cutting BOLA, fuzz, concurrency, DPDP & load suite | Security matrix + k6 budgets | ⬜ Pending |
| **Step 14** | CI/CD, Docker/Cloud Run preflight, monitoring, backups, launch | Restore drill + preflight exit `0` | ⬜ Pending |
