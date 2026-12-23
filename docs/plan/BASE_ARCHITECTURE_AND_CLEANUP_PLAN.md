# BahiHisab — Deep Base Architecture, Cleanup & Foundation Plan

> **Purpose:** Complete audit of the existing `bahihisab-monorepo` (cloned from BahiPen) and exact blueprint for:
> 1. Removing all unused old-project tables, migrations, modules, jobs, scripts, tests, docs, and admin UI features.
> 2. Keeping & adapting proven reusable infrastructure (auth, OTP, storage, Redis cache, rate limit, idempotency, worker, monitoring, UI kit).
> 3. Designing the **clean global models, shared configs, folder structure, and global core logic** before writing any BahiHisab feature code.
>
> **Status:** Planning only — **no source code deleted yet.** Implement step-by-step after review.

---

## 1. Golden Strategy: Clean Core First

The repository already has battle-tested SaaS infrastructure (FastAPI async, SQLModel, Alembic, Redis, S3/R2/GCS, MSG91 OTP, Brevo/SMTP, Cloud Tasks/Celery worker, Next.js Admin + shadcn/ui + TanStack Table, exact `Decimal` money utils, i18n, idempotency, Prometheus metrics).

However, **~65% of the business modules and DB tables belong to BahiPen (expense splitting, groups, loans, friend ledgers, budgets, Splitwise imports, recurring expenses, personal AI finance chat)**. Keeping them in BahiHisab causes:
- Bloated migrations, slow tests, dead imports, confusing naming (`group_id` vs `shop_id`).
- Accidental coupling between personal ledger logic and retail POS/inventory logic.
- Harder onboarding for future developers & AI agents.

**Principle:** **Keep the engine, replace the domain.** Strip out every BahiPen domain artifact cleanly, establish the clean BahiHisab base layer (`models`, `mixins`, `enums`, `guards`, `services`, `shared`), generate **one clean baseline migration**, and then build features cleanly on top.

---

## 2. Complete Monorepo Audit Matrix (`KEEP` / `ADAPT` / `REMOVE`)

### 2.1 Database Models (`packages/db/src/core_db/models/` — 37 Current Files)

| Model File | Table(s) | Decision | Reason / BahiHisab Action |
|---|---|:---:|---|
| `user.py` | `users` | **ADAPT** | Keep universal identity; ensure `mobile_number` (`UNIQUE`) is primary login key for BahiPen Phase 2 link; drop personal-ledger relationships (`groups`, `loans`, `budgets`, etc.) |
| `user_session.py` | `user_sessions` | **ADAPT** | Keep multi-device refresh tokens; add optional `active_shop_id` context |
| `otp.py` | `otps` | **KEEP** | Directly powers `+91` 4-digit mobile OTP & email verification |
| `user_consent.py` | `user_consents` | **KEEP** | DPDP Act 2023 compliance (Terms/Privacy consent) |
| `user_preference.py` | `user_preferences` | **ADAPT** | Keep language (`en`/`hinglish`/`hi`) & notification prefs; trim personal currency/expense fields |
| `attachment.py` | `attachments` | **ADAPT** | Reuse for purchase bill photos, waste proofs, product images, shop logo, PDFs (add `shop_id`) |
| `idempotency.py` | `idempotency_records` | **KEEP** | Critical for safe mobile retries, offline sync, and subscription checkout |
| `background_job.py` | `background_jobs` | **KEEP** | Track OCR jobs, bulk Excel imports, PDF generation |
| `import_job.py` | `import_jobs` | **ADAPT** | Repurpose from Splitwise import → **Product Excel/CSV bulk import** (`shop_id`) |
| `notification.py` | `notifications` | **ADAPT** | Reuse for low stock/expiry alerts, admin announcements, system messages |
| `notification_outbox.py` | `notification_outbox` | **KEEP** | Proven transactional outbox pattern (reference for `integration_outbox`) |
| `notification_setting.py` | `notification_settings` | **KEEP** | Per-user alert preferences (expiry, low stock, daily summary) |
| `activity_log.py` | `activity_logs` | **ADAPT** | Reuse/adapt for immutable `admin_audit_logs` & shop audit trail (add `old_value_json`, `new_value_json`, `ip_address`) |
| `app_version.py` | `app_versions` | **KEEP** | Powers Admin Force Update & `min_supported_version` |
| `platform_config.py` | `platform_configs` | **ADAPT** | Becomes `system_settings` (maintenance mode, business-type templates, QR schema config) |
| `contact.py` | `contacts` | **KEEP** | Reused for public website contact & support ticket intake |
| `blog.py` | `blogs` | **OPTIONAL KEEP** | Keep only if `bahihisab.com` marketing blog CMS is needed; otherwise remove to stay lean |
| `category.py` | `categories` | **ADAPT** | Convert from expense categories → **Shop Product Categories** (or vertical defaults) |
| `group.py` | `groups` | **REMOVE** | Old BahiPen expense-splitting concept (replaced by `shops`) |
| `group_member.py` | `group_members` | **REMOVE** | Replaced by `shop_members` |
| `group_debt.py` | `group_debts` | **REMOVE** | Expense-split debt simplification (unused) |
| `friend_ledger.py` | `friend_ledgers` | **REMOVE** | Pairwise friend balances (unused) |
| `user_balance.py` | `user_balances` | **REMOVE** | Personal net balances (unused) |
| `transaction.py` | `transactions` | **REMOVE** | Replaced by `invoices`, `purchases`, `waste_logs` |
| `transaction_payer.py` | `transaction_payers` | **REMOVE** | Multi-payer split logic (unused) |
| `transaction_split.py` | `transaction_splits` | **REMOVE** | Bill splitting logic (unused) |
| `transaction_history.py` | `transaction_histories` | **REMOVE** | Replaced by immutable `stock_movements` & `invoice_items` |
| `financial_summary.py` | `financial_summaries` | **REMOVE** | Personal monthly summary (replaced by shop sales/profit queries) |
| `recurring_transaction.py` | `recurring_transactions` | **REMOVE** | Recurring expenses (unused) |
| `budget.py` | `budgets` | **REMOVE** | Personal category budgets (unused) |
| `loan.py` | `loans` | **REMOVE** | Personal loans (unused) |
| `debt_reminder.py` | `debt_reminders` | **REMOVE** | Personal debt reminders (unused) |
| `invitation.py` | `invitations` | **REMOVE** | Group invites (replaced by `shop_members` `status='invited'`) |
| `organization.py` | `organizations` | **REMOVE** | Old org abstraction (replaced cleanly by `shops`) |
| `organization_member.py` | `organization_members` | **REMOVE** | Replaced by `shop_members` |
| `contact_alias.py` | `user_contact_aliases` | **REMOVE** | Friend/Splitwise contact aliasing (unused) |
| `ai_conversation.py` | `ai_conversations` | **REMOVE** | Personal AI finance chat (not in BahiHisab MVP/PRD) |

**Result:** **37 old models → ~15 kept/adapted models** + **21 clean new BahiHisab domain models** (`shops`, `shop_members`, `products`, `product_batches`, `stock_movements`, `invoices`, `invoice_items`, `invoice_qr_tokens`, `purchases`, `purchase_items`, `waste_logs`, `integration_outbox`, `plans`, `plan_prices`, `features`, `plan_features`, `shop_subscriptions`, `subscription_payments`, `shop_usage_counters`, `admin_users`, `admin_audit_logs`, `coupons`, `global_products`). *(Note: `system_settings` replaces/adapts `platform_config.py`; `admin_audit_logs` adapts `activity_log.py`.)*

---

### 2.2 Database Enums (`packages/db/src/core_db/enums/` — 8 Current Files)

| File | Decision | Action |
|---|:---:|---|
| `auth.py` | **ADAPT** | Keep `UserStatus`, `TokenType`; add `ShopRole` (`owner`, `manager`, `cashier`, `stock_manager`, `accountant`), `AdminRole` (`super_admin`, `support`, `finance`, `catalog_manager`), `MemberStatus` |
| `common.py` | **KEEP** | Keep shared utility enums (`AppPlatform`, `AppEnvironment`, `SortOrder`, etc.) |
| `notification.py` | **ADAPT** | Trim group/debt types; add `LOW_STOCK`, `EXPIRY_SOON`, `OUT_OF_STOCK`, `OCR_COMPLETED`, `OCR_FAILED`, `SUBSCRIPTION_EXPIRING` |
| `modules.py` | **ADAPT** | Update file categories & entity types (`PURCHASE_BILL`, `WASTE_PROOF`, `PRODUCT_IMAGE`, `SHOP_LOGO`, `INVOICE_PDF`) |
| `budget.py` | **REMOVE** | Old BahiPen domain |
| `financial.py` | **REMOVE** | Old split/loan/expense types (replace with `business.py` & `pos.py`) |
| `group.py` | **REMOVE** | Old group/Splitwise types |
| `organization.py` | **REMOVE** | Replaced by `shop.py` |

**New Enum Files to Add:**
- `shop.py`: `BusinessType`, `ShopRole`, `MemberStatus`, `InvoiceTemplate`, `QrMode`
- `inventory.py`: `ProductUnit`, `StockMovementType`, `WasteReason` (incl. `theft`), `GlobalProductStatus`
- `billing.py`: `PaymentMode` (`upi`, `cash`, `udhar`, `mixed`), `PaymentStatus`, `OcrStatus` (incl. `failed`)
- `subscription.py`: `SubscriptionStatus`, `FeatureValueType`, `PaymentGateway`, `SubscriptionPaymentStatus`, `DiscountType`, `OutboxTarget`, `OutboxStatus`

---

### 2.3 Alembic Migrations (`packages/db/alembic/versions/` — 15 Current Files)

All 15 existing migrations (`3e241878745d_initial_schema.py` through `m8n9o0p1q2r3_widen_ai_conversation_message_text_to_text.py`) belong to the old BahiPen schema.

| Decision | Action |
|---|---|
| **REMOVE ALL 15 old migrations** | Because BahiHisab uses a **fresh isolated PostgreSQL database**, delete all 15 old revision files (git history still preserves them if ever needed) and generate **one clean squashed baseline migration**: `0001_initial_bahihisab_schema.py` with all tables, CHECK constraints, partial indexes, and UUID PKs. |
| **Reset `alembic/env.py` imports** | Ensure only the new clean `core_db.models` are registered in `target_metadata`. |

---

### 2.4 Backend API Modules (`apps/api-app/app/modules/` — 36 Top-Level Modules)

| Module | Decision | Reason / Action |
|---|:---:|---|
| `auth` | **ADAPT** | Convert primary flow to **mobile `+91` 4-digit OTP login** issuing shop-scoped JWT (`user_id`, `shop_id`, `role`); keep refresh rotation & logout |
| `otp` | **KEEP** | Reuse directly with MSG91 SMS OTP + rate limit + lockout |
| `users` | **ADAPT** | Keep `/me`, profile, language, FCM token, DPDP export; remove friend/group/balance logic |
| `user_sessions` | **KEEP** | Multi-device session management |
| `user_preferences` | **ADAPT** | Trim to language (`en`/`hinglish`/`hi`) & alert prefs |
| `attachments` | **ADAPT** | Add `shop_id` scoping + categories (`PURCHASE_BILL`, `WASTE_PROOF`, `PRODUCT_IMAGE`, `SHOP_LOGO`, `INVOICE_PDF`) |
| `idempotency` | **KEEP** | Critical for offline billing & payment webhooks |
| `jobs` | **KEEP** | Async job status polling (OCR, Excel import, exports) |
| `imports` | **ADAPT** | Delete `imports/bahipen/` & `imports/splitwise/`; rebuild as **Product Excel/CSV Bulk Import** |
| `notifications` | **ADAPT** | Reuse for stock/expiry/OCR/admin notifications |
| `notification_settings` | **KEEP** | Alert toggles |
| `activity_logs` | **ADAPT** | Convert to shop/admin audit event service |
| `app_version` | **KEEP** | Force-update mobile version check |
| `monitoring` | **KEEP** | Health & Prometheus metrics |
| `common` | **KEEP** | Base repository/schema helpers |
| `reports` | **ADAPT** | Replace personal/group reports with **Sales, Payment Split, Profit & Margin, Purchase, Waste, Low-Stock, Expiry, Top-Selling** |
| `categories` | **ADAPT** | Repurpose for **Product Categories** per shop/vertical |
| `public` | **ADAPT** | Keep `contacts`, `legal`; add `public/invoices` (`/i/{short_token}` Smart QR web preview); keep/drop `blogs` per decision |
| `admin` | **ADAPT** | See Section 2.5 below |
| `groups` | **REMOVE** | Old BahiPen domain |
| `group_members` | **REMOVE** | Replaced by `shop_members` |
| `group_debts` | **REMOVE** | Unused |
| `friend_ledgers` | **REMOVE** | Unused |
| `user_balances` | **REMOVE** | Unused |
| `transactions` | **REMOVE** | Replaced by `invoices`, `purchases`, `waste_logs` |
| `transaction_payers` | **REMOVE** | Unused |
| `transaction_splits` | **REMOVE** | Unused |
| `transaction_histories` | **REMOVE** | Unused |
| `financial_summaries` | **REMOVE** | Unused |
| `recurring_transactions` | **REMOVE** | Unused |
| `budgets` | **REMOVE** | Unused |
| `loans` | **REMOVE** | Unused |
| `debt_reminders` | **REMOVE** | Unused |
| `invitations` | **REMOVE** | Replaced by `shop_members` invite flow |
| `organizations` | **REMOVE** | Replaced by `shops` |
| `organization_members` | **REMOVE** | Replaced by `shop_members` |
| `settlements` | **REMOVE** | Unused |
| `ai_agent` | **REMOVE** | Personal finance chat & RAG markdowns (keep `core_services.ai` factory for **Purchase Bill OCR**!) |
| `ai_conversations` | **REMOVE** | Unused |

---

### 2.5 Admin API Modules (`apps/api-app/app/modules/admin/` — 14 Current)

| Module | Decision | Action |
|---|:---:|---|
| `auth` | **ADAPT** | Isolate to `admin_users` table + 2FA/OTP + internal `AdminRole` RBAC |
| `dashboard` | **ADAPT** | Replace counts with Total Shops, DAU, Paid Subs, MRR, Today's Bills, Pending OCR Jobs, Quick Alerts |
| `analytics` | **ADAPT** | Revenue (7/30/90d), Signups vs Churn, Business-Type Split, Plan Duration Mix |
| `subscriptions` | **ADAPT** | Full CRUD for `plans`, `plan_prices` (`0/1/3/6/9/12`M), `features`, `plan_features`, `coupons`, payments, manual assignment/trial extension |
| `audit_logs` | **ADAPT** | Immutable `admin_audit_logs` (`old_value_json`, `new_value_json`, `ip_address`) |
| `settings` | **ADAPT** | Manage `system_settings` (maintenance mode, business-type module templates, QR schema version) |
| `app_version` | **KEEP** | Force update (`min_supported_version`, `latest_version`) |
| `notifications` | **ADAPT** | Targeted in-app broadcast banners (by plan / business type / all) |
| `contacts` | **KEEP** | Support tickets / feedback inbox |
| `system` | **KEEP** | DB pool, Redis, worker health |
| `users` | **ADAPT** | Shop owner lookup & account status (keep lightweight alongside `shops`) |
| `categories` | **ADAPT** | Manage default product categories per vertical |
| `blogs` | **OPTIONAL KEEP** | Keep only if `bahihisab.com` blog CMS is wanted |
| `groups` | **REMOVE** | Replace with **`admin/shops`** |

**New Admin Modules to Add:**
- `admin/shops` (search, detail drawer, usage meters, extend trial, reset usage counter, suspend)
- `admin/global_products` (master barcode catalog, crowd-sourced pending review queue, merge duplicates, bulk CSV upload)
- `admin/ocr_jobs` (status/confidence table, side-by-side image vs extracted JSON debugger, 1-click retry)
- `admin/outbox` (`integration_outbox` monitor for `bahipen`, `tally`, `marg`, manual retry/purge, QR decode health)
- `admin/payments` (Razorpay/Cashfree txns, offline manual payment recording, B2B GST PDF generator, refunds)

---

### 2.6 Jobs, Workers, Seeds, Scripts & Old Docs

| Path | Decision | Action |
|---|:---:|---|
| `apps/api-app/app/jobs/friend_ledger_job.py` | **REMOVE** | Old BahiPen job |
| `apps/api-app/app/jobs/import_job.py` | **ADAPT** | Rebuild as **Product Excel/CSV Bulk Import Job** |
| `apps/api-app/app/workers/celery_worker.py` | **ADAPT** | Rename/clean task registrations (`ocr.extract_purchase`, `import.products_csv`, `outbox.dispatch`, `subscription.expire_sweep`, `pdf.generate_invoice`) |
| `apps/worker-app/worker_app/tasks/financial/` | **REMOVE** | Old debt/ledger tasks |
| `apps/worker-app/worker_app/tasks/email/`, `sms/`, `pdf/`, `imports/`, `general_tasks.py` | **KEEP / ADAPT** | Keep infra; add `ocr/` and `outbox/` task folders |
| `apps/api-app/seeds/seed_categories.py` | **ADAPT** | Convert to seed **product categories**, **plans/prices/features**, and **business-type templates** |
| `apps/api-app/seeds/seed_blogs.py` & `seeds/data/` | **REMOVE / OPTIONAL** | Old BahiPen comparison blog seeds |
| `apps/api-app/scripts/delete_user_created_groups.py` | **REMOVE** | Old BahiPen maintenance |
| `apps/api-app/scripts/fix_all_balances.py` | **REMOVE** | Old BahiPen maintenance |
| `apps/api-app/scripts/recalculate_summaries.py` | **REMOVE** | Old BahiPen maintenance |
| `apps/api-app/scripts/reset_db_and_seed.py` | **ADAPT** | Reset & seed clean BahiHisab schema + plans + default super admin |
| `apps/api-app/scripts/preflight_release.py` | **KEEP** | Great production safety check |
| `apps/api-app/scripts/run_prod.sh` | **KEEP** | Production entrypoint |
| `apps/api-app/docs/*` (16 old BahiPen docs) | **REMOVE** | Old BahiPen docs (`AI_TRANSACTION_FLOW.md`, `loan_management.md`, `INVESTMENT_GROUP_WORKFLOW.md`, etc.) — `docs/` at repo root is now the single docs hub |

---

### 2.7 `apps/admin-web` Features (`src/features/` — 14 Current)

| Feature / Route | Decision | Action |
|---|:---:|---|
| `auth`, `system`, `audit-logs`, `app-version`, `settings`, `contacts`, `notifications`, `dashboard`, `analytics`, `subscriptions`, `users`, `categories` | **KEEP / ADAPT** | Reuse UI shell, tables, sheets, charts; wire to BahiHisab APIs |
| `groups` (+ `app/(dashboard)/groups/`) | **REMOVE** | Replace with **`shops`** |
| `blogs` (+ `app/(dashboard)/blogs/`) | **OPTIONAL KEEP** | Keep only if blog CMS is wanted |
| *(New)* `global-products`, `ocr-jobs`, `outbox`, `payments`, `coupons`, `business-templates` | **BUILD NEW** | Core BahiHisab Super Admin modules |

---

### 2.8 Test Suite (`apps/api-app/tests/` — 61 Current Files)

- **KEEP (~24 tests):** `conftest.py`, `test_brand_config.py`, `test_auth_cache.py`, `test_auth_lockout.py`, `test_otp_fallback.py`, `test_refresh_token_grace.py`, `test_profile_security.py`, `test_cache.py`, `test_cache_manager.py`, `test_redis_tag_cache.py`, `test_redis_ttl_safeguard.py`, `test_rate_limiter.py`, `test_idempotency.py`, `test_turnstile.py`, `test_brevo_email.py`, `test_fcm_credentials.py`, `test_secret_manager.py`, `test_docs_security.py`, `test_dpdp_compliance.py`, `test_distributed_tracing.py`, `test_prometheus_metrics.py`, `test_preflight_and_readiness.py`, `test_production_release_guards.py`, `test_final_release_hardening.py`, `test_p0_security_fixes.py`, `test_p1_batch3_security.py`, `test_async_infrastructure.py`, `test_async_and_read_replicas.py`, `test_cursor_pagination.py`, `test_i18n.py`, `test_db.py`, `test_batch_notifications.py`, `test_tombstone_archival.py`, `test_public_api_protection.py`.
- **REMOVE (~22 old domain tests):** `test_ai_agent_safety.py`, `test_ai_chat_stream.py`, `test_ai_daily_limit.py`, `test_ai_summary_localization.py`, `test_bola_permissions.py` *(replace with `test_shop_tenant_isolation.py`)*, `test_categories_cache.py` *(adapt)*, `test_csv_streaming_import.py` *(adapt for products)*, `test_debt_reminders.py`, `test_expense_group_investment.py`, `test_financial_integrity.py`, `test_financial_precision.py` *(keep money precision part, drop split math)*, `test_friend_deletion_lifecycle.py`, `test_group_activity_log.py`, `test_group_balances.py`, `test_group_income_expense_tracking.py`, `test_incremental_debt.py`, `test_p1_batch4_worker_scheduler.py` *(adapt)*, `test_phase_a_calculations.py`, `test_reports.py` *(adapt)*, `test_roundtrip_export_import.py`, `test_section_1c_scaling.py`, `test_simple_loan_flow.py`, `test_transactions_all_ordering.py`, `test_transactions_filtered.py`.
- **ADD NEW tests:** `test_shop_tenant_isolation.py`, `test_shop_rbac_permissions.py`, `test_invoice_and_stock_movements.py`, `test_offline_delta_sync.py`, `test_smart_invoice_qr.py`, `test_purchase_ocr_confirm.py`, `test_waste_logs.py`, `test_subscription_limits_and_expiry.py`, `test_integration_outbox.py`.

---

## 3. Target Clean Monorepo File & Folder Structure

```text
bahihisab-monorepo/
├── apps/
│   ├── api-app/                          # FastAPI REST API Server (Shop + Public + Admin)
│   │   ├── app/
│   │   │   ├── api/internal/tasks/       # Cloud Tasks / Worker webhook endpoints
│   │   │   ├── core/
│   │   │   │   ├── config.py             # Env-only Settings (DB, Redis, Secrets, Providers)
│   │   │   │   ├── constants.py          # App/API constants (no secrets)
│   │   │   │   ├── auth_deps.py          # get_current_user, get_current_shop, require_permission, require_feature
│   │   │   │   ├── security.py           # JWT (with shop_id/role), AES-256 QR cipher, bcrypt async
│   │   │   │   ├── docs.py               # Dynamic Swagger/ReDoc using BRAND
│   │   │   │   ├── enums.py              # Re-export from core_db.enums
│   │   │   │   ├── lifespan.py           # Startup/shutdown (DB, Redis, HTTP pools)
│   │   │   │   ├── logging.py            # Structured JSON + trace_id logging
│   │   │   │   ├── metrics.py & prometheus.py
│   │   │   │   ├── redis.py
│   │   │   │   └── turnstile.py
│   │   │   ├── middleware/               # ResponseInterceptor, Localize, Maintenance, AppVersion, Monitoring, SecurityHeaders
│   │   │   ├── infrastructure/           # Task dispatcher, Job executor, Outbox publisher
│   │   │   ├── jobs/                     # product_import_job.py, subscription_sweep_job.py
│   │   │   ├── modules/
│   │   │   │   ├── auth/                 # Mobile OTP login + JWT (user_id, shop_id, role) + refresh
│   │   │   │   ├── otp/                  # Send/verify OTP + rate limits
│   │   │   │   ├── users/                # /me profile, language, FCM token, DPDP export
│   │   │   │   ├── user_sessions/        # Multi-device session mgmt
│   │   │   │   ├── user_preferences/     # Language & alert prefs
│   │   │   │   ├── shops/                # Shop setup, business_type modules, invoice_config_json
│   │   │   │   ├── shop_members/         # Multi-role team invite & granular permissions_json
│   │   │   │   ├── categories/           # Shop product categories
│   │   │   │   ├── products/             # Product master, barcode lookup, Excel bulk import
│   │   │   │   ├── inventory/            # Batches, Low Stock / Out of Stock / Expiring Soon alerts, stock_movements
│   │   │   │   ├── invoices/             # Sales bills, immutable snapshots, PDF render, void
│   │   │   │   ├── qr_invoices/          # Smart JSON QR v1.0 generator (inline/hybrid), AES-256 decode
│   │   │   │   ├── purchases/            # Supplier bills, OCR upload/review/confirm atomic stock update
│   │   │   │   ├── waste_logs/           # Damaged/expired/leaked/theft entry & auto cost loss
│   │   │   │   ├── sync/                 # Offline delta sync (POST /sync/push, GET /sync/pull)
│   │   │   │   ├── billing_reports/      # Sales, Profit, Payment Split, GST, Reorder, Expiry, Top Items, PDF/XLSX
│   │   │   │   ├── subscriptions/        # Plans, checkout, webhooks, usage counters, coupons
│   │   │   │   ├── integrations/         # BahiPen link consent, Tally/Marg exports, outbox helpers
│   │   │   │   ├── attachments/          # Presigned S3/R2 uploads & compression
│   │   │   │   ├── notifications/ & notification_settings/
│   │   │   │   ├── idempotency/          # Idempotency-Key guard
│   │   │   │   ├── jobs/                 # Background job status API
│   │   │   │   ├── app_version/          # Force update check
│   │   │   │   ├── monitoring/           # Health/metrics
│   │   │   │   ├── public/               # contacts, legal, invoices (/i/{short_token} preview)
│   │   │   │   ├── admin/                # Isolated admin_users RBAC:
│   │   │   │   │   ├── auth/, dashboard/, analytics/, shops/, users/,
│   │   │   │   │   ├── subscriptions/, payments/, coupons/, global_products/,
│   │   │   │   │   ├── ocr_jobs/, outbox/, business_templates/, categories/,
│   │   │   │   │   ├── notifications/, contacts/, app_version/, settings/,
│   │   │   │   │   ├── audit_logs/, system/
│   │   │   │   └── router.py
│   │   │   └── main.py
│   │   ├── seeds/                        # seed_plans.py, seed_business_templates.py, seed_categories.py, seed_admin.py
│   │   ├── scripts/                      # reset_db_and_seed.py, preflight_release.py, run_prod.sh
│   │   └── tests/                        # Infra + new BahiHisab domain tests
│   │
│   ├── worker-app/                       # Dedicated Async Background Worker
│   │   └── worker_app/
│   │       ├── main.py, config.py, registry.py, task_relay.py
│   │       └── tasks/                    # email/, sms/, pdf/, imports/, ocr/, outbox/, subscriptions/
│   │
│   ├── admin-web/                        # Super Admin Portal (admin.bahihisab.com — Next.js)
│   │   └── src/
│   │       ├── app/(auth)/login/, app/(dashboard)/...
│   │       ├── components/               # layout/, auth/, shared/
│   │       └── features/                 # dashboard, analytics, shops, users, subscriptions,
│   │                                     # payments, coupons, global-products, ocr-jobs, outbox,
│   │                                     # business-templates, categories, notifications,
│   │                                     # contacts, app-version, settings, audit-logs, system
│   │
│   ├── web/                              # [NEW] Shop Web Dashboard (bahihisab.com — Next.js)
│   │   └── src/app/                      # OTP login, inventory, bulk Excel import, purchases,
│   │                                     # invoice designer, barcode sticker PDF, team, reports,
│   │                                     # subscription billing, public /i/[short_token] preview
│   │
│   └── mobile/                           # [NEW] Shop Mobile POS (React Native Expo)
│       └── src/
│           ├── db/                       # WatermelonDB schema, models, sync engine
│           ├── navigation/               # Auth stack + 5-tab hub (Home, Stock, Scan, Reports, Settings)
│           ├── screens/                  # All 16+ screens matching docs/ui/
│           ├── components/               # BigButton, MoneyText (tabular-nums), QrCard, QtyStepper
│           ├── services/                 # api client, scanner, thermal ESC/POS printer, whatsapp share
│           ├── store/                    # Zustand (cart, activeShop, syncStatus)
│           └── theme/                    # Tokens synced from docs/ui/bahihisab_design_system.md
│
├── packages/
│   ├── common/                           # Brand, exceptions, i18n, JWT/AES, money & qty Decimal, QR schema v1.0, RBAC matrix
│   ├── db/                               # Base mixins, SQLModel tables, enums, Alembic (single baseline), session/pool
│   ├── services/                         # Storage (S3/R2/GCS), SMS (MSG91), Email (Brevo/SMTP), Push (FCM), AI/OCR, Cache, Tasks
│   ├── shared/                           # TS BRAND_CONFIG, API client, NextAuth, query policies, hooks, theme
│   ├── types/                            # Shared TS enums & DTOs (shop, product, invoice, purchase, waste, plan, admin)
│   ├── ui/                               # Shared shadcn/ui + BahiHisab design tokens (reused by admin-web & web)
│   ├── eslint-config/
│   └── typescript-config/
│
└── docs/
    ├── plan/                             # Master planning docs (incl. this file)
    ├── row/                              # Preserved raw requirement sources
    └── ui/                               # Design system + 16 HTML/PNG prototypes
```

---

## 4. Global Database Base Models & Mixins (`packages/db/src/core_db/base.py`)

Reuse existing `BaseUUIDModel`, `LightBaseModel`, `AuditModel`, `SoftDeleteModel`, `AuditSoftDeleteModel` and **add 3 BahiHisab-essential mixins**:

| Mixin | Fields / Behavior | Used By |
|---|---|---|
| `TenantMixin` | `shop_id: UUID` (`foreign_key="shops.id"`, `index=True`, `nullable=False`) | Every shop-owned table (`products`, `product_batches`, `stock_movements`, `invoices`, `purchases`, `waste_logs`, `shop_members`, `shop_subscriptions`, `shop_usage_counters`, `integration_outbox`) |
| `SyncableMixin` | `updated_at` (indexed for delta pull), `is_deleted: bool`, `deleted_at: Optional[datetime]` | Offline-synced tables (`products`, `product_batches`, `invoices`) |
| `TenantSyncModel` | Combines `BaseUUIDModel` + `TenantMixin` + `SyncableMixin` + `created_by` | `products`, `invoices` |
| `ImmutableLedgerMixin` | `LightBaseModel` (`id`, `created_at`) — **no `updated_at`, no soft delete** | `stock_movements`, `admin_audit_logs`, `invoice_items` |

**Global Column Precision Rules:**
- **Money:** `Numeric(12, 2)` — never `Float`.
- **Quantity:** `Numeric(12, 3)` — supports `0.500 kg`, `1.250 ltr`.
- **Percentage (GST/Discount):** `Numeric(5, 2)` — `0, 5, 12, 18, 28`.
- **Dynamic Vertical Data:** PostgreSQL `JSONB` with `server_default='{}'::jsonb` (`modules_config_json`, `invoice_config_json`, `metadata_json`, `permissions_json`, `ocr_raw_json`).
- **Primary Keys:** UUIDv7 (`uuid6.uuid7` already in `base.py`!) — time-sortable AND collision-free across offline mobile devices & BahiPen sync.

---

## 5. Global Configs, Constants & Separation Rules

| Layer | Location | What Belongs Here | Never Put Here |
|---|---|---|---|
| **Secrets & Env** | `.env` → `apps/api-app/app/core/config.py` (`Settings`) | `DATABASE_URL`, `REDIS_URL`, `SECRET_KEY`, `QR_ENCRYPTION_KEY`, `MSG91_*`, `BREVO_*`, `RAZORPAY_*`, `S3_*`, `OPENAI_API_KEY`/`GROQ_API_KEY`, `INTERNAL_TASK_SECRET` | Brand name, colors, logo paths, domain constants |
| **Brand Constants (PY)** | `packages/common/src/core_common/brand.py` | `BRAND_NAME`, `BRAND_SLUG`, `BRAND_DOMAIN`, legal name, address, logo/icon/favicon URLs | Secrets, DB URLs |
| **Brand Constants (TS)** | `packages/shared/src/config/brand.ts` | `BRAND_CONFIG` (`name`, `namePrefix`, `nameAccent`, `domain`, `assets`, `storageKeys`) | Secrets, API keys |
| **DB & Domain Constants** | `packages/db/src/core_db/constants.py` | Column max lengths, timeouts, pool sizes, `DEFAULT_CURRENCY="INR"`, `DEFAULT_GST_PERCENT=18`, `SMART_QR_SCHEMA_VERSION="1.0"`, `SMART_QR_INLINE_MAX_BYTES` | API routes |
| **Business-Type Defaults** | `packages/common/src/core_common/business_types.py` | Default enabled modules, units, required/optional fields for `kirana`, `medical`, `garments`, `hardware`, `general` (overridable from Admin `system_settings`) | Hardcoded UI conditionals |
| **RBAC Matrix** | `packages/common/src/core_common/permissions.py` | Canonical role → permission maps for both **Shop roles** (`owner`, `manager`, `cashier`, `stock_manager`, `accountant`) & **Admin roles** (`super_admin`, `support`, `finance`, `catalog_manager`) | Ad-hoc `if role == ...` checks in routers |
| **Design Tokens** | `packages/ui/src/styles/theme.css` + mobile theme | `#07382D`, `#00AF66`, `#A3E635`, `#FFFFFF`, `#F4F4F5`, `#E4E4E7`, `Roboto`, `tabular-nums`, radii, spacing | Inline hex literals |

---

## 6. Global Shared Logic & Core Services (Build Once, Use Everywhere)

1. **Exact Money, Qty & GST Engine** (`packages/common/src/core_common/money.py`)
   - Extend existing `to_decimal()` & `quantize_money()` with:
     - `quantize_qty(val)` (3 decimal places for `kg`/`ltr`)
     - `calculate_line_totals(qty, unit_price, discount, tax_rate, inclusive_tax=False)`
     - `calculate_effective_monthly(final_price, duration_months)`
2. **Multi-Tenant Shop Context & RBAC Dependency** (`apps/api-app/app/core/auth_deps.py`)
   - `get_current_shop_member()` extracts `user_id`, `shop_id`, `role` from JWT, verifies active `shop_members` row (Redis cached), and rejects cross-shop access immediately.
   - `require_permission("can_delete_bill")` / `require_role("owner", "manager")` merges default role matrix + `permissions_json` overrides.
   - `get_current_admin(allowed_roles=...)` validates **isolated `admin_users`** JWT/session (never normal shop `users`!).
3. **Subscription Feature & Quota Guard** (`apps/api-app/app/modules/subscriptions/guards.py`)
   - `require_feature("ocr_purchase_scan")` (boolean check via Redis-cached active plan, 5–10 min TTL).
   - `check_and_increment_limit("monthly_bills_limit")` (atomic Redis/DB check against `shop_usage_counters`; returns `403 UPGRADE_REQUIRED` with current usage + limit).
   - Shared `resolve_effective_plan(db, shop_id)` automatically falls back to `free` if `ends_at < NOW()`.
4. **Atomic Stock Movement Service** (`apps/api-app/app/modules/inventory/stock_service.py`)
   - Single helper `apply_stock_movement(db, shop_id, product_id, batch_id, movement_type, qty_change, reference_id, user_id)` — **the ONLY function allowed to mutate `products.stock_qty` or `product_batches.qty_available`**, always writing an immutable `stock_movements` row inside the caller's DB transaction.
5. **Sequential Invoice Number Generator** (`apps/api-app/app/modules/invoices/numbering.py`)
   - Row-locked (`SELECT ... FOR UPDATE` on `shops`) atomic increment returning `f"{invoice_prefix}-{next_invoice_seq}"`. Supports offline client provisional numbers reconciled on sync.
6. **Smart JSON Invoice QR `v1.0` Module** (`packages/common/src/core_common/smart_qr.py`)
   - Canonical Pydantic schema (`InvoiceQRPayloadV1`), deterministic JSON serialization, compression + byte-size check (`inline_json` vs `hybrid_url`), AES-256-GCM encrypt/decrypt helper using `QR_ENCRYPTION_KEY`, and `short_token` generator.
7. **Transactional Integration Outbox Emitter** (`apps/api-app/app/modules/integrations/outbox.py`)
   - `emit_outbox_event(db, shop_id, event_type, payload, target_system="bahipen")` called inside the SAME DB transaction as invoice/purchase/waste commits. Worker polls/executes pending rows with exponential backoff.
8. **Offline Delta Sync Engine Helper** (`apps/api-app/app/modules/sync/service.py`)
   - Idempotent push keyed by `(shop_id, client_sync_id)` + cursor-based pull (`updated_at > since`) returning tombstones (`is_deleted=True`) so mobile deletes stay consistent.
9. **Purchase Bill OCR Pipeline Interface** (`packages/services/src/core_services/ocr/`)
   - Extend existing `core_services/ai/` factory with a pluggable `BillOCRInterface` (`extract_invoice(image_bytes) -> ExtractedPurchaseDTO`) returning structured supplier + line items + confidence score + provider name.
10. **Shared Cache Keys** (`packages/services/src/core_services/cache/keys.py`)
    - Add namespaced keys: `shop_barcode(shop_id, barcode)`, `shop_member(shop_id, user_id)`, `shop_active_plan(shop_id)`, `shop_usage(shop_id, feature, period)`, `global_barcode(barcode)`, `qr_payload(short_token)`, `business_templates()`.
11. **Shared Error & i18n Registry** (`packages/common/src/core_common/i18n/`)
    - Keep `ManagedException(status_code, code)` pattern with English (`en`) + Hinglish/Hindi (`hi`) messages for every new module (`SHOP_NOT_FOUND`, `INSUFFICIENT_STOCK`, `UPGRADE_REQUIRED`, `FEATURE_DISABLED`, `INVALID_QR_TOKEN`, `OCR_FAILED`, `DUPLICATE_SYNC_ID`, etc.).

---

## 7. Frontend Shared Architecture (`packages/shared`, `packages/types`, `packages/ui`)

### `packages/types/src/` (Replace old types)
- **REMOVE:** `blogs.ts` *(if dropping blogs)*
- **KEEP/ADAPT:** `api.ts`, `auth.ts`, `users.ts`, `app-version.ts`, `contacts.ts`, `monitoring.ts`, `categories.ts` *(product categories)*, `enums.ts` *(replace group/loan enums with `BusinessType`, `ShopRole`, `AdminRole`, `PaymentMode`, `WasteReason`, `OcrStatus`, `SubscriptionStatus`)*
- **ADD:** `shops.ts`, `products.ts`, `invoices.ts`, `purchases.ts`, `waste.ts`, `subscriptions.ts`, `global-products.ts`, `outbox.ts`

### `packages/shared/src/`
- **KEEP:** `config/brand.ts`, `api/client.ts`, `auth/store.ts`, `auth/guard.tsx`, `core/auth.ts`, `query/*`, `hooks/*`, `store/use-app-dialog.ts`, `theme/theme-customizer-context.tsx`, `utils/cn.ts`, `utils/errors.ts`.
- **ADD:** `utils/currency.ts` (Indian `₹12,450` formatting), `utils/permissions.ts` (mirror backend RBAC matrix for UI button hiding), `utils/upi.ts` (`upi://pay?...` URI builder), `constants/business-types.ts`.

### `packages/ui/src/`
- **KEEP ALL** shadcn/ui primitives, forms, `data-table`, `page-shell`, `stat-card`, `metric-trend-card`, `status-badge`, `theme-customizer`, wrappers.
- **UPDATE:** `src/styles/theme.css` tokens to align with `docs/ui/bahihisab_design_system.md` (`#07382D`, `#00AF66`, `#A3E635`, `#F4F4F5`, `#E4E4E7`, `tabular-nums` utility).
- **ADD:** `components/money-text.tsx` (always `₹` + Indian comma format + `tabular-nums`), `components/qr-display.tsx`, `components/stock-badge.tsx`.

---

## 8. Safe Step-by-Step Execution Order (Cleanup → Clean Base → Build)

Do **NOT** delete everything blindly in one giant commit. Follow these 8 gated steps:

1. **Step 1 — Git Safety Checkpoint:** Create a clean branch `chore/bahihisab-clean-base` from current commit so old BahiPen code remains safely inspectable in git history.
2. **Step 2 — Refresh Tooling:** Run `uv sync` (fix old copied `.venv` paths), `pnpm install` (populate root `node_modules`), and point local `.env` to a clean `bahihisab_db`.
3. **Step 3 — Remove Old BahiPen Artifacts:** Delete the 19 unused DB models, 4 unused enum files, 15 old Alembic migrations, 20 unused API modules, `admin/groups`, old jobs/seeds/scripts, `apps/api-app/docs/*`, old `admin-web/src/features/groups`, and 22 old domain tests (listed in Section 2).
4. **Step 4 — Add Global Foundation Layer:**
   - `packages/common`: `business_types.py`, `permissions.py`, `smart_qr.py`, extended `money.py`
   - `packages/db`: `TenantMixin`/`SyncableMixin`/`TenantSyncModel`, clean enums, **new BahiHisab models (25 tables)**
   - `packages/services`: `ocr/` interface, updated `cache/keys.py`
   - `apps/api-app/app/core`: updated `auth_deps.py` (`get_current_shop_member`, `require_permission`, `get_current_admin`), `security.py` (AES-256 QR cipher)
5. **Step 5 — Generate & Apply Clean Baseline Migration:**
   - `cd packages/db && uv run alembic revision --autogenerate -m "initial_bahihisab_schema"`
   - Inspect CHECK constraints (`waste_logs.reason` incl. `theft`, `purchases.ocr_status` incl. `failed`), partial indexes, and UUID PKs.
   - Apply `alembic upgrade head` against fresh `bahihisab_db`.
6. **Step 6 — Seed Essential Master Data:**
   - `seed_plans.py` (`free`, `starter`, `pro`, `enterprise` + `0/1/3/6/9/12`M prices + features)
   - `seed_business_templates.py` (5 vertical templates in `system_settings`)
   - `seed_admin.py` (initial `super_admin` in `admin_users`)
   - `seed_categories.py` (default product categories per vertical)
7. **Step 7 — Verify Clean Base (Gate Before Feature Dev):**
   - `uv run python -m compileall app` (0 errors)
   - `npx pyright app/` (0 errors)
   - `uv run pytest` (all kept infra/security/auth/base tests green)
   - `pnpm --filter @repo/admin-web exec tsc --noEmit` & build green
   - Live `/api/v1/health` returns `200 OK`
8. **Step 8 — Start Feature Phases (from [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)):**
   - Phase 1 (Auth/OTP, Shops, Products, Invoices, Sync, Subscriptions, Admin Phase 1, Mobile MVP)
   - Phase 2 (OCR, Smart JSON QR, Alerts, Waste, Designer, Global Catalog)
   - Phase 3 (Multi-Role Team, Outbox/BahiPen/ERP, Force Update, GST PDF)

---

## 9. Quick Decisions Needed Before Step 1 Implementation

1. **Internal Package Names (`@repo/*` & `bahipen_*`):**
   - *Option A (Recommended for speed):* Keep internal names as-is (`core_common`, `@repo/ui`, etc.) — zero import churn; all user-facing brand is already `BahiHisab`.
   - *Option B:* Rename every internal package/import to `bahihisab_*` / `@bahihisab/*` during cleanup (1 extra pass, cleaner repo identity forever).
2. **`blogs` Module (API + Admin UI):** Keep for `bahihisab.com` SEO blog, or remove to keep base minimal?
3. **`admin_users` Table:** Use a **completely separate `admin_users` table** (as designed in `code (2).md` — strongest security isolation) instead of `users.role = SUPERADMIN`? *(Recommended: Yes.)*
4. **Mobile & Web Apps:** Confirm whether `apps/mobile/` (Expo) and `apps/web/` (Shop Dashboard) will live inside this same monorepo under `apps/`.
