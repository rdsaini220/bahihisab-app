# BahiHisab — Product Requirements Document (PRD)

**Version:** 1.0 (Consolidated Baseline)  
**Product:** BahiHisab Mobile App • Web Dashboard (`bahihisab.com`) • Super Admin Portal (`admin.bahihisab.com`)  
**Stack Target:** React Native Expo (WatermelonDB + Vision Camera) • Next.js (App Router, Tailwind, shadcn/ui) • FastAPI • PostgreSQL • Redis • S3/R2

---

## 1. Access Control & RBAC Matrices

### 1.1 Shop-Side Roles (`shop_members`)
A single business account (`shops`) invites staff using mobile number OTP.

| Role (`role`) | Billing & Scan | Inventory & Stock | Purchase OCR | Waste / Damage | Reports & Profit | Settings & Team |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Owner** (`owner`) | Full | Full | Full | Full | Full | Full |
| **Manager** (`manager`) | Full | Full | Full | Full | Limited (No Margin) | No |
| **Cashier** (`cashier`) | Full (No Delete) | View Only | No | No | Today's Sales Only | No |
| **Stock Manager** (`stock_manager`) | No | Full | Full | Full | Stock Reports Only | No |
| **Accountant** (`accountant`) | View Only | View Only | View Only | View Only | Full | No |

**Granular Per-User Overrides (`permissions_json`):**
- `can_edit_price` (boolean)
- `can_delete_bill` (boolean)
- `can_give_discount` (boolean)
- `can_view_profit` (boolean)

### 1.2 Platform Admin Roles (`admin_users` — strictly isolated from shop `users`)
| Admin Role | Dashboard & Analytics | Shops & Users | Plans & Pricing | Payments & Refunds | Master Barcode Catalog | Support & System Logs |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Super Admin** (`super_admin`) | Full | Full (Ban/Edit/Override) | Full | Full | Full | Full |
| **Support Agent** (`support`) | Basic | View + Extend Trial + Reset Sync | View Only | View Only | Edit/Approve | Full Tickets |
| **Finance** (`finance`) | Revenue Only | View Only | View Only | Full (GST/Refunds) | No | View Billing Logs |
| **Catalog Manager** (`catalog_manager`) | No | No | No | No | Full (Bulk Upload/Merge) | No |

---

## 2. Shop Product Functional Requirements

### Module A: Auth, Onboarding & Business-Type Setup
- **UI:** [1._login_otp_verification](../ui/1._login_otp_verification/code.html), [2._business_type_shop_setup](../ui/2._business_type_shop_setup/code.html)
- **Requirements:**
  1. Login with `+91` mobile number and **4-digit OTP** (`POST /auth/otp/send`, `POST /auth/otp/verify`). Trust badge: *"Safe & Secure • Works Offline"*.
  2. `mobile_number` is unique and serves as the future identity key for **BahiPen** account linking.
  3. First-time shop setup captures: `business_type` (`kirana`, `medical`, `garments`, `hardware`, `general`), `name` (Shop Name), optional `gstin`, and optional `upi_id`.
  4. Selecting `business_type` auto-populates `shops.modules_config_json` and dynamically customizes fields on **Add Product**, **Purchase OCR**, and **Inventory** screens.
  5. New shops automatically receive an active `Free` plan (`shop_subscriptions`, `duration_months = 0`, `ends_at = NULL`).

### Module B: Home Dashboard
- **UI:** [3._home_dashboard](../ui/3._home_dashboard/code.html)
- **Requirements:**
  1. Header displays shop name, business type badge, notifications bell, and profile icon.
  2. **Hero Summary Card** (`#07382D` / `#023325`): Today's Sales total (`₹`), Bills count, UPI total, Cash total, and alert pills (`X Expiring Soon`, `Y Low Stock`).
  3. High-contrast `#A3E635` primary CTA: **Scan & Create Bill** (plus center floating `Scan` FAB in bottom nav).
  4. **Quick Actions Grid:** `Purchase Bill Scan`, `Add Product`, `Stock Alerts`, `Waste / Damage`, `Reports`, `Design Invoice` (and `Quick Add` / `Share QR Poster` from `code.md`).
  5. **Recent Bills:** Latest 3–5 bills with bill number, relative timestamp, payment badge (`UPI Paid`, `Cash`, `Udhar`), total (`₹`), and `View All`.
  6. Dashboard KPIs compute locally while offline and refresh seamlessly after sync.

### Module C: Fast Camera Barcode/QR Billing & Quick Add
- **UI:** [4._barcode_scanner_live_cart](../ui/4._barcode_scanner_live_cart/code.html), [5._quick_add_item_modal](../ui/5._quick_add_item_modal/code.html)
- **Requirements:**
  1. Top viewfinder powered by `react-native-vision-camera` with `#A3E635` corner brackets, flashlight toggle, manual barcode keyboard button, haptic/sound beep on scan, and floating toast (`✓ Scanned: <Product> (+1)`).
  2. Bottom sheet shows `Current Bill (N Items)`, `+ Quick Add` chip, line rows with unit price, `- / +` qty steppers, inline line total, and sticky footer (`Total ₹` + `Generate Bill`).
  3. Barcode lookup checks **local WatermelonDB first (<5ms)**, falling back to cached API/Redis `GET /products/barcode/{code}`, then `global_products`. If still unknown, prompt one-tap quick create.
  4. **Quick Add Modal** supports loose/no-barcode goods: search bar, popular chips (`Sugar`, `Dal`, `Rice`, `Loose Item`), large numeric price input, optional item name, and quick qty/weight pills (`1`, `2`, `5`, `0.5 kg`, `1 kg`). Saves `invoice_items` with `product_id = NULL` and immutable `name_snapshot`.
  5. **Offline-First Billing:** Every bill gets a UUID `client_sync_id` on device and writes immediately to WatermelonDB. Sync pushes via `POST /sync/push` (idempotent) and pulls team updates via `GET /sync/pull?since=<ts>`.
  6. Respects `monthly_bills_limit` usage counter (shows soft upgrade prompt when exceeded; never blocks access to existing data).

### Module D: Checkout, Dynamic UPI QR & Smart JSON Invoice QR
- **UI:** [6._checkout_smart_invoice_qr](../ui/6._checkout_smart_invoice_qr/code.html), [15._scan_external_invoice_qr](../ui/15._scan_external_invoice_qr/code.html)
- **Requirements:**
  1. Success banner displays `Invoice #1043 Ready`, item count, shop name, and bold total `₹`.
  2. **Dual QR Tabs:**
     - **Pay via UPI:** Standard dynamic `upi://pay?pa=<upi_id>&pn=<shop_name>&am=<amount>&cu=INR&tn=<invoice_no>` QR for GPay/PhonePe/Paytm.
     - **Smart Invoice QR:** Structured JSON payload (`schema_version = "1.0"`) containing shop GSTIN, invoice meta, items, qty, unit price, tax, and total.
  3. **Hybrid QR Capacity & Security Strategy:**
     - *Small invoices (≤ 5–8 items within safe QR byte capacity):* compressed `inline_json`.
     - *Larger invoices:* `hybrid_url` encoding `https://bahihisab.com/i/<short_token>` with AES-256 encrypted JSON stored in `invoice_qr_tokens`.
     - *Normal phone camera fallback:* opens a clean web invoice preview page.
     - *Authorized scanner fallback (BahiHisab/Tally/Marg):* decodes structured JSON to auto-fill purchase/import forms.
  4. **Payment Mode Selector:** `UPI`, `Cash`, `Udhar (Credit)` (`mixed` supported in DB schema).
  5. **Actions:** Primary `Mark Paid & New Bill` (`#A3E635` CTA), plus `Share WhatsApp` (`wa.me` / PDF), `Print Bill` (Bluetooth ESC/POS 58mm/80mm), and `Download PDF`.
  6. **Scan Supplier Invoice QR (Screen 15):** Camera + Gallery image import scans any valid BahiHisab JSON QR, displays verified badge, supplier info, invoice #, date, line items, total, and 1-tap `Import All Items to Inventory`.

### Module E: Purchase Bill Photo Scan (AI/OCR Auto-Fill)
- **UI:** [5._purchase_bill_photo_scan](../ui/5._purchase_bill_photo_scan/code.html)
- **Requirements:**
  1. Feature-gated by `ocr_purchase_scan` (boolean or monthly quota).
  2. Mobile compresses captured photo and uploads directly to S3/R2 via presigned URL.
  3. Backend creates `purchases` row (`ocr_status = 'processing'`) and dispatches async OCR job to Redis/worker.
  4. Vision/OCR LLM extracts structured JSON (`supplier_name`, `supplier_gstin`, `invoice_no`, `invoice_date`, `total_amount`, `items[]` with `name`, `qty`, `purchase_price`, `mrp`, `batch_number`, `expiry_date`), saved in `ocr_raw_json` (`ocr_status = 'extracted'`).
  5. Review screen lets user verify/edit header fields, toggle/edit individual detected rows, or `Re-take` photo.
  6. Tapping **Save Purchase & Update Stock** executes a **single atomic DB transaction**: updates `purchases.ocr_status = 'confirmed'`, inserts `purchase_items`, creates/increments `product_batches`, recalculates `products.stock_qty`, appends `stock_movements` (`movement_type = 'purchase'`), and emits `purchase.confirmed` to `integration_outbox`.

### Module F: Product Master, Alerts & Waste Management
- **UI:** [7._smart_add_product](../ui/7._smart_add_product/code.html), [8._products_inventory_hub](../ui/8._products_inventory_hub/code.html), [9._expiring_soon_out_of_stock](../ui/9._expiring_soon_out_of_stock/code.html), [10._damaged_waste_stock_entry](../ui/10._damaged_waste_stock_entry/code.html)
- **Requirements:**
  1. **3-Way Product Addition:**
     - Manual entry with business-type adaptive fields (`Kirana`: loose toggle, expiry, batch; `Medical`: batch, expiry, salt/composition, schedule; `Garments`: size, color, variants; `Hardware`: box/piece/meter, bulk tiers).
     - Barcode scan API lookup (`GET /products/barcode/{code}` checking shop DB → `global_products` → external API).
     - Bulk Excel/CSV import via Web Dashboard (`excel_bulk_import` flag).
  2. **Inventory Hub (Screen 8):** Displays total product count, search with inline barcode icon, filter chips with live counts (`All`, `Low Stock`, `Expiring Soon`, `Out of Stock`, `Waste / Damaged`), thumbnail/icon, selling price, stock/expiry badge, and row menu.
  3. **Stock Alerts (Screen 9):** Separate tabbed action queues:
     - **Expiring Soon** (configurable 7/15/30-day window; quick actions: `Mark Discount`, `Move to Waste`, `Restock`)
     - **Out of Stock** (`qty == 0`; quick action: `Restock`)
     - **Low Stock** (`0 < qty <= low_stock_threshold`; quick action: `Restock`)
  4. **Damaged / Waste Stock Entry (Screen 10):** Search/scan item, view current stock & unit cost, select reason (`Expired`, `Damaged`, `Leaked / Spoiled`, `Theft / Missing`), adjust quantity, display live **Estimated Stock Loss Value** (`qty × purchase_price`), add optional remark & photo proof, and commit atomically (`waste_logs` + `product_batches` + `products.stock_qty` + `stock_movements` + `integration_outbox` `waste.logged`).
  5. **Stock Integrity:** Every stock change MUST insert an immutable row in `stock_movements`. Never mutate `stock_qty` silently.
  6. **Custom Barcode/QR Stickers:** Generate printable barcode/QR labels for local/loose items without manufacturer barcodes.

### Module G: Custom Invoice Designer
- **UI:** [12._invoice_designer](../ui/12._invoice_designer/code.html)
- **Requirements:**
  1. Feature-gated by `custom_invoice_designer`.
  2. Live preview reflecting changes immediately (`shops.invoice_config_json`).
  3. Template presets: `Thermal 58mm`, `Standard A4`, `Minimal` (plus `Thermal 80mm` and compact WhatsApp PDF/image).
  4. Toggleable elements: `Show Shop Logo`, `Show GSTIN`, `Show Customer Phone`, `Embed Smart JSON Invoice QR`, `Show UPI Payment QR`.
  5. Accent color swatches (`Dark Green`, `Emerald`, `Classic Black`, `Royal Blue`, etc.) and custom footer thank-you message / T&C.

### Module H: Reports, Hisab & Analytics
- **UI:** [11._reports_analytics](../ui/11._reports_analytics/code.html)
- **Requirements:**
  1. Date range selector (`Today`, `This Week`, `This Month`, custom).
  2. Top 2×2 KPI cards: `Total Sales`, `Net Profit` (`Selling - Purchase snapshot - Waste Loss`), `Purchase Bills`, `Waste Loss`.
  3. 7-day sales bar chart (`#00AF66` bars, today in `#A3E635`, % trend vs previous week).
  4. Drill-down rows: `Daily Sales & Payment Split (UPI/Cash/Udhar)`, `Low Stock & Reorder Report`, `Expiry & Waste Loss Summary`, `Top Selling Products`.
  5. One-tap `Export Report (PDF / Excel)`.
  6. Respects RBAC (`Cashier` sees Today's Sales only; `Manager` cannot view profit margin unless `can_view_profit = true`).

### Module I: Team & Multi-Role Management + Settings
- **UI:** [13._team_multi_role_management](../ui/13._team_multi_role_management/code.html), [14._shop_settings_preferences](../ui/14._shop_settings_preferences/code.html)
- **Requirements:**
  1. Team screen lists Owner + active/invited staff (`max_team_members` enforced), `+ Add Staff` via mobile OTP, per-member edit/disable, granular permission toggles, and Role Permissions Summary matrix.
  2. Settings hub includes Shop Profile edit, `Business Type & Modules`, `Team & Multi-Role Access`, `Invoice Designer`, `Smart JSON QR Settings`, `UPI & Payment QR`, `Bluetooth Thermal Printer`, `Bulk Excel Upload (bahihisab.com)`, `App Language (English/Hinglish)`, highlighted **`Link with BahiPen (Coming Soon)`** card, and `Logout`.

### Module J: Shop Web Dashboard (`bahihisab.com`)
- Built with Next.js App Router + Tailwind CSS + shadcn/ui + TanStack Table (sharing `@repo/ui` and `@repo/shared`).
- Key screens: Login (OTP), Dashboard overview, Products & Bulk Excel/CSV Upload, Inventory Alerts & Waste logs, Purchases (incl. OCR review), Invoices & Smart QR preview (`/i/[short_token]`), Invoice Designer, Barcode Sticker PDF print sheet, Team Management, Reports/Exports, Subscription & Billing.

---

## 3. Super Admin Portal Functional Requirements (`admin.bahihisab.com`)

1. **Executive Overview Dashboard:** KPI cards (Total Shops, DAU, Paid Subs, MRR, Today's Bills, Pending OCR Jobs), charts (Revenue 7/30/90d, Signups vs Churn, Business Type split, Duration mix), Quick Alerts (failed payment webhooks, high OCR failure rate, stuck outbox retries).
2. **Shops & Tenants Management:** Searchable/filterable table (name, mobile, business type, city/state, plan, expiry, status), detail drawer (GSTIN, UPI, counts, staff, monthly usage meters), admin actions (manually assign/upgrade/extend trial, reset usage counter, suspend/unsuspend, view audit trail).
3. **Subscription Plans, Pricing & Coupons:** CRUD for `plans`, multi-duration `plan_prices` (`0, 1, 3, 6, 9, 12` months with auto `effective_monthly` & GST %), `features`/`plan_features` flag & limit matrix, and `coupons` (`percent`/`flat`, `min_duration_months`, `max_uses`, validity window).
4. **Payments, GST Invoices & Refunds:** Transaction table (Razorpay/Cashfree/manual), offline payment entry, B2B GST invoice PDF generator, refund triggers & webhook reconciliation.
5. **Global Master Barcode Catalog:** Verified `global_products` CRUD, crowd-sourced pending review queue (`Approve` / `Edit` / `Merge Duplicate`), bulk Excel/CSV upload.
6. **OCR Purchase Bill Monitor:** Job table (`processing`, `extracted`, `failed`, `confirmed`, confidence score, provider), side-by-side image vs JSON debug view, 1-click retry.
7. **Business-Type Module Templates:** Zero-code config of default enabled modules and mandatory/optional fields per vertical (`system_settings`).
8. **Smart Invoice QR & BahiPen Integration Monitor:** `integration_outbox` queue viewer (`bahipen`, `tally`, `marg`), manual retry/purge, QR decode health & schema version metrics.
9. **Support, Broadcasts & App Version Control:** Targeted in-app banners, force update (`min_supported_version`, `latest_version`, maintenance mode toggle), support ticket/feedback inbox.
10. **Security & Audit Logs:** Isolated `admin_users` auth (with 2FA/OTP + strict session timeout) and immutable `admin_audit_logs` capturing `admin_user_id`, `action`, `entity_type`, `entity_id`, `old_value_json`, `new_value_json`, `ip_address`, `created_at`.

---

## 4. Non-Functional Requirements (NFRs)

| Category | Requirement |
|---|---|
| **Performance** | Barcode lookup `< 5ms` (local DB / indexed Postgres + Redis); checkout flow `< 20–30s` for 5 items; press feedback `< 100ms`. |
| **Financial Accuracy** | Zero floating-point math. PostgreSQL `NUMERIC(12, 2)` for money, `NUMERIC(12, 3)` for quantities; Python `Decimal` (`core_common.money`). |
| **Offline Reliability** | Local-first billing via WatermelonDB; idempotent `client_sync_id` push; delta pull by `updated_at`. |
| **Multi-Tenant Security** | Strict `shop_id` enforcement on every query from JWT claims; separate `admin_users` auth; bcrypt async password hashing. |
| **Data Encryption & QR Safety** | AES-256 encrypted payloads in `invoice_qr_tokens`; TLS in transit; presigned upload URLs; blocked executable uploads. |
| **Auditability & Immutability** | Immutable `invoice_items` price/tax snapshots, immutable `stock_movements`, immutable `admin_audit_logs`, soft deletes (`deleted_at`) for offline sync safety. |
| **Accessibility & Usability** | Minimum `48px` touch targets, high-contrast light mode for bright shop lighting, `tabular-nums` for prices/counts, English + Hinglish copy. |
| **Scalability** | Async FastAPI workers via Redis/Cloud Tasks for OCR, Excel import, PDF generation, and `integration_outbox` delivery. |
| **Compliance** | Indian GST invoicing readiness (`GSTIN`, tax rates `0/5/12/18/28%`, `18%` SaaS GST), DPDP Act 2023 alignment (already modeled in monorepo). |
