# BahiHisab — System Architecture & Database Design

> Consolidated from [code (1).md](../row/code%20%281%29.md), [code (2).md](../row/code%20%282%29.md), [BahiHisab Bill App Plan.docx](../row/BahiHisab%20Bill%20App%20Plan.docx), and all **7 SQL blueprint files** (`code.sql` through `code (6).sql`).

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Clients["Client Layer"]
        MOB["Mobile App (Expo RN)\nVision Camera + WatermelonDB"]
        WEB["Shop Web Dashboard\nNext.js (bahihisab.com)"]
        ADM["Super Admin Portal\nNext.js (admin.bahihisab.com)"]
    end

    subgraph Backend["API & Async Layer (bahihisab-monorepo)"]
        API["apps/api-app\nFastAPI REST + JWT + RBAC"]
        WRK["apps/worker-app\nAsync Task & Webhook Worker"]
        REDIS["Redis\nCache + Rate Limit + Queues"]
    end

    subgraph Data["Data & Storage Layer"]
        PG["PostgreSQL\nUUID PKs + shop_id Isolation"]
        OBJ["Object Storage (S3 / R2)\nBill Photos, Waste Proofs, PDFs"]
    end

    subgraph External["External & Phase 2 Integrations"]
        OCR["Vision / OCR LLM\nPurchase Bill Extraction"]
        BC["Barcode API\n+ global_products Catalog"]
        PGW["Razorpay / Cashfree\nSubscription Payments"]
        SMS["MSG91\nMobile OTP"]
        BP["BahiPen / Tally / Marg\nWebhook Outbox Consumers"]
    end

    MOB <-->|"REST + Delta Sync"| API
    WEB <-->|"REST"| API
    ADM <-->|"Admin REST"| API
    MOB -->|"Presigned Upload"| OBJ
    API <--> PG
    API <--> REDIS
    API -->|"Enqueue Jobs"| WRK
    WRK <--> PG
    WRK <--> OBJ
    WRK --> OCR
    WRK --> BP
    API --> BC
    API --> PGW
    API --> SMS
```

---

## 2. Core Data Flows

### 2.1 Offline-First Billing & Delta Sync
```mermaid
sequenceDiagram
    participant C as Mobile App (WatermelonDB)
    participant A as FastAPI (/api/v1/sync)
    participant DB as PostgreSQL

    C->>C: Scan barcode (local lookup <5ms)
    C->>C: Save bill locally with client_sync_id (UUID)
    Note over C: Instant receipt & UPI QR even offline
    C->>A: POST /sync/push (unsynced bills & stock changes)
    A->>DB: Check UNIQUE(shop_id, client_sync_id)
    DB-->>A: Insert idempotently + stock_movements
    A-->>C: Ack synced IDs
    C->>A: GET /sync/pull?since=last_sync_ts
    A->>DB: Query updated_at > since scoped by shop_id
    DB-->>A: Team delta changes
    A-->>C: Merge into local SQLite
```

### 2.2 Purchase Bill Photo → AI/OCR Auto-Fill
1. Mobile compresses bill photo → requests presigned upload URL → uploads directly to S3/R2.
2. Backend inserts `purchases` row (`ocr_status = 'processing'`) and enqueues OCR worker job.
3. Worker runs Vision/OCR model → extracts JSON (`supplier_name`, `invoice_no`, `invoice_date`, `total_amount`, `items[]` with buy price, MRP, batch, expiry) → saves `ocr_raw_json` & sets `ocr_status = 'extracted'`.
4. User reviews/edits rows on Screen `5._purchase_bill_photo_scan` and taps **Save Purchase & Update Stock**.
5. Single atomic DB transaction: sets `ocr_status = 'confirmed'`, inserts `purchase_items`, updates/creates `product_batches`, updates `products.stock_qty`, logs `stock_movements` (`purchase`), and emits `purchase.confirmed` to `integration_outbox`.

### 2.3 Smart JSON Invoice QR (Hybrid Encrypted Model)
- On invoice save, backend generates canonical JSON (`schema_version = "1.0"`).
- **Small bill (≤ 5–8 items within QR capacity):** `qr_mode = 'inline_json'` (compressed JSON embedded directly).
- **Larger bill:** `qr_mode = 'hybrid_url'` encoding `https://bahihisab.com/i/<short_token>`, while full AES-256 encrypted JSON lives in `invoice_qr_tokens.encrypted_payload`.
- **Normal camera scan:** opens clean web invoice preview.
- **BahiHisab / Tally / Marg scan:** decodes structured JSON to auto-fill purchase/import forms and increments `scan_count`.

### 2.4 Multi-Tenant & Subscription Enforcement
- **JWT Claims:** `user_id`, `shop_id`, `role`. Every query enforces `WHERE shop_id = current_user.shop_id`.
- **RBAC Guard:** Sensitive endpoints validate both `role` and `permissions_json` overrides.
- **Feature Guard (cached in Redis 5–10 min):** `check_feature(shop_id, 'ocr_purchase_scan')` and `check_limit(shop_id, 'monthly_bills_limit')` compare active `shop_subscriptions` + `plan_features` + `shop_usage_counters`, returning `403 Upgrade Required` on exhaustion.
- **Expiry Fallback:** Background job marks expired subs `expired`, promotes any `queued` renewal, or falls back to Free tier limits (never deleting shop data).

---

## 3. Core Architectural Database Rules
1. **UUID Primary Keys** (`gen_random_uuid()` / UUIDv7 in monorepo) across every table — collision-free for offline sync and future BahiPen linking.
2. **Exact Numeric Types (No Floats):** `NUMERIC(12, 2)` for money, `NUMERIC(12, 3)` for quantities (supports `0.500 kg`), `NUMERIC(5, 2)` for GST/discount percentages.
3. **Immutable Snapshots & Audit Ledgers:** `invoice_items` snapshots `name_snapshot`, `unit_price`, `purchase_price_snap`, `tax_rate`; `stock_movements` records every `+/-`; `admin_audit_logs` is append-only.
4. **Offline Sync Ready:** `updated_at`, `deleted_at` (soft delete), and `client_sync_id` (unique per shop).
5. **Vertical Flexibility:** `shops.modules_config_json` and `products.metadata_json` (`JSONB`) adapt cleanly for `kirana`, `medical`, `garments`, `hardware`, and `general`.

---

## 4. Consolidated PostgreSQL Schema Reference (25 Tables)

### A. Core Identity & Tenancy ([code.sql](../row/code.sql)) — 3 Tables
| Table | Key Columns | Notes |
|---|---|---|
| `users` | `id`, `mobile_number UNIQUE`, `name`, `email`, `is_active` | Universal identity linking to BahiPen |
| `shops` | `id`, `owner_id`, `name`, `business_type`, `gstin`, `upi_id`, `invoice_prefix`, `next_invoice_seq`, `invoice_config_json`, `modules_config_json`, `deleted_at` | Multi-tenant root |
| `shop_members` | `id`, `shop_id`, `user_id`, `role`, `permissions_json`, `status` | `UNIQUE(shop_id, user_id)`; 5 roles |

### B. Products, Batches & Stock Ledger ([code (1).sql](../row/code%20%281%29.sql)) — 3 Tables
| Table | Key Columns | Notes |
|---|---|---|
| `products` | `id`, `shop_id`, `barcode`, `sku`, `name`, `category`, `unit`, `is_loose_item`, `purchase_price`, `selling_price`, `mrp`, `tax_rate`, `stock_qty`, `low_stock_threshold`, `metadata_json`, `is_active`, `deleted_at` | Cached total stock + dynamic JSONB fields |
| `product_batches` | `id`, `shop_id`, `product_id`, `batch_number`, `expiry_date`, `purchase_price`, `mrp`, `qty_available` | Powers Kirana/Medical expiry tracking |
| `stock_movements` | `id`, `shop_id`, `product_id`, `batch_id`, `movement_type`, `qty_change`, `reference_id`, `created_by` | Immutable `sale`/`purchase`/`waste`/`adjustment`/`return` ledger |

### C. Billing, Line Items & Smart QR ([code (2).sql](../row/code%20%282%29.sql)) — 3 Tables
| Table | Key Columns | Notes |
|---|---|---|
| `invoices` | `id`, `shop_id`, `invoice_number`, `client_sync_id`, `customer_name`, `customer_phone`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `payment_mode`, `payment_status`, `created_by`, `deleted_at` | `UNIQUE(shop_id, invoice_number)` & `UNIQUE(shop_id, client_sync_id)` |
| `invoice_items` | `id`, `invoice_id`, `product_id` (nullable), `batch_id`, `name_snapshot`, `unit_snapshot`, `qty`, `unit_price`, `purchase_price_snap`, `discount_amount`, `tax_rate`, `tax_amount`, `line_total` | `product_id=NULL` supports loose Quick Add |
| `invoice_qr_tokens` | `id`, `invoice_id UNIQUE`, `qr_mode`, `short_token UNIQUE`, `encrypted_payload`, `schema_version`, `scan_count` | `inline_json` / `hybrid_url`, AES-256 |

### D. Purchases (OCR) & Waste Logs ([code (3).sql](../row/code%20%283%29.sql)) — 3 Tables
| Table | Key Columns | Notes |
|---|---|---|
| `purchases` | `id`, `shop_id`, `supplier_name`, `supplier_phone`, `supplier_gstin`, `invoice_no`, `invoice_date`, `total_amount`, `bill_image_url`, `ocr_status`, `ocr_raw_json`, `created_by` | `manual`/`processing`/`extracted`/`confirmed` *(add `'failed'` in migration!)* |
| `purchase_items` | `id`, `purchase_id`, `product_id`, `name_extracted`, `qty`, `purchase_price`, `mrp`, `batch_number`, `expiry_date`, `line_total` | Reviewed before stock commit |
| `waste_logs` | `id`, `shop_id`, `product_id`, `batch_id`, `qty`, `reason`, `loss_amount`, `photo_url`, `note`, `created_by` | `expired`/`damaged`/`leaked`/`other` *(add `'theft'` to match UI Screen 10!)* |

### E. Ecosystem Outbox ([code (4).sql](../row/code%20%284%29.sql)) — 1 Table
| Table | Key Columns | Notes |
|---|---|---|
| `integration_outbox` | `id`, `shop_id`, `target_system`, `event_type`, `payload_json`, `sync_status`, `retry_count`, `processed_at` | Targets: `bahipen`, `tally`, `marg` |

### F. Subscriptions & Usage ([code (6).sql](../row/code%20%286%29.sql)) — 7 Tables
| Table | Key Columns | Notes |
|---|---|---|
| `plans` | `id`, `code UNIQUE`, `name`, `description`, `sort_order`, `is_active` | `free`, `starter`, `pro`, `enterprise` |
| `plan_prices` | `id`, `plan_id`, `duration_months`, `currency`, `base_price`, `discount_percent`, `final_price`, `effective_monthly`, `gst_percent`, `is_active` | `UNIQUE(plan_id, duration_months)` for `0, 1, 3, 6, 9, 12` |
| `features` | `id`, `code UNIQUE`, `name`, `value_type` | `boolean` or `limit` |
| `plan_features` | `id`, `plan_id`, `feature_id`, `is_enabled`, `limit_value` | `NULL` = unlimited |
| `shop_subscriptions` | `id`, `shop_id`, `plan_id`, `plan_price_id`, `duration_months`, `starts_at`, `ends_at`, `status`, `auto_renew`, `amount_paid`, `gst_amount` | `active`/`expired`/`cancelled`/`queued`/`grace_period` |
| `subscription_payments` | `id`, `subscription_id`, `shop_id`, `gateway`, `gateway_order_id`, `gateway_payment_id`, `amount`, `gst_amount`, `total_paid`, `status`, `paid_at` | `razorpay`/`cashfree`/`manual` |
| `shop_usage_counters` | `id`, `shop_id`, `feature_code`, `period_month`, `used_count` | `UNIQUE(shop_id, feature_code, period_month)` |

### G. Super Admin Portal ([code (2).md](../row/code%20%282%29.md)) — 5 Tables
| Table | Key Columns | Notes |
|---|---|---|
| `admin_users` | `id`, `email UNIQUE`, `name`, `password_hash`, `role`, `is_active`, `last_login_at` | Isolated internal RBAC |
| `admin_audit_logs` | `id`, `admin_user_id`, `action`, `entity_type`, `entity_id`, `old_value_json`, `new_value_json`, `ip_address` | Append-only governance log |
| `coupons` | `id`, `code UNIQUE`, `discount_type`, `discount_value`, `min_duration_months`, `max_uses`, `used_count`, `valid_from`, `valid_until`, `is_active` | Promo engine |
| `global_products` | `id`, `barcode UNIQUE`, `name`, `brand`, `category`, `unit`, `mrp`, `image_url`, `status`, `submitted_by` | Shared master barcode catalog |
| `system_settings` | `key PRIMARY KEY`, `value_json`, `updated_by`, `updated_at` | Business templates, app version, maintenance |

---

## 5. Critical Indexes ([code (5).sql](../row/code%20%285%29.sql) + Subscriptions)
- `idx_products_shop_barcode` on `products(shop_id, barcode) WHERE deleted_at IS NULL` — `< 5ms` scan lookup
- `idx_products_low_stock` on `products(shop_id, stock_qty) WHERE is_active = TRUE AND deleted_at IS NULL`
- `idx_batches_expiry` on `product_batches(shop_id, expiry_date) WHERE qty_available > 0`
- `idx_invoices_shop_date` on `invoices(shop_id, created_at DESC) WHERE deleted_at IS NULL`
- `idx_products_updated` / `idx_invoices_updated` on `(shop_id, updated_at)` — offline delta sync
- `idx_outbox_pending` on `integration_outbox(sync_status, created_at) WHERE sync_status = 'pending'`
- `idx_shop_sub_active` on `shop_subscriptions(shop_id, status, ends_at DESC)`
- `idx_usage_lookup` on `shop_usage_counters(shop_id, feature_code, period_month)`

---

## 6. Core Schema Enhancements to Catch Before Migrations
1. Add `'failed'` to `purchases.ocr_status` CHECK constraint (referenced in Admin OCR Monitor).
2. Add `'theft'` to `waste_logs.reason` CHECK constraint (shown on UI Screen 10 as *Theft / Missing*).
3. Add `ocr_provider` and `ocr_confidence_score` columns on `purchases` (needed for Admin OCR debug metrics).
4. Consider `customers` / `udhar_payments` table when expanding Udhar credit tracking beyond per-invoice `payment_status`.
5. Add `support_tickets` & `announcements` tables (or reuse existing `contacts` / `notifications` models in `bahihisab-monorepo`).
