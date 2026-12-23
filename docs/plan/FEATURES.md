# BahiHisab — Master Feature Catalog & Matrix

> Maps every planned feature across **Mobile App**, **Shop Web Dashboard**, **Backend/Platform**, **Subscriptions**, and **Super Admin Portal** to its UI screen (`docs/ui/`), DB table(s), feature flag code, and release phase.

**Phase Legend:**
- **P1 (MVP):** Core billing, inventory, UPI QR, offline sync, basic reports & core admin
- **P2 (Smart):** OCR purchase scan, Smart JSON QR, stock alerts, waste logs, invoice designer, thermal print, global catalog
- **P3 (Scale):** Multi-role team permissions, BahiPen sync, Tally/Marg ERP APIs, B2B GST invoice PDF, force update

---

## 1. Auth, Onboarding & Shop Setup

| Feature | Platform | UI Screen | DB Tables | Phase |
|---|---|---|---|---|
| Mobile number (`+91`) + 4-digit OTP login | Mobile, Web | `1._login_otp_verification` | `users`, `otps` | P1 |
| Universal `mobile_number` identity (for BahiPen link) | Backend | — | `users` | P1 |
| 1-minute Shop Setup (Name, GSTIN optional, UPI ID optional) | Mobile, Web | `2._business_type_shop_setup` | `shops` | P1 |
| Business Type selector (`kirana`, `medical`, `garments`, `hardware`, `general`) | Mobile, Web | `2._business_type_shop_setup` | `shops.business_type`, `modules_config_json` | P1 |
| Dynamic field/module toggling by business type | Mobile, Web, Admin | `2`, `7`, `14` | `shops.modules_config_json`, `system_settings` | P1 |
| App language switch (`English` / `Hinglish`) | Mobile | `14._shop_settings_preferences` | user preference | P1 |

---

## 2. Home Dashboard & Fast Billing (POS Core)

| Feature | Platform | UI Screen | DB Tables | Feature Flag | Phase |
|---|---|---|---|---|---|
| Today's Sales hero card (Total, Bills, UPI, Cash) | Mobile | `3._home_dashboard` | `invoices` | — | P1 |
| Alert badges on dashboard (`Expiring Soon`, `Low Stock`) | Mobile | `3._home_dashboard` | `products`, `product_batches` | `expiry_alerts` | P2 |
| Quick Actions grid (6 tiles: Purchase Scan, Add Product, Stock Alerts, Waste, Reports, Design Invoice) | Mobile | `3._home_dashboard` | — | — | P1/P2 |
| Recent bills feed with payment badges (`UPI Paid`, `Cash`, `Udhar`) | Mobile | `3._home_dashboard` | `invoices` | — | P1 |
| Live Camera Barcode/QR Scanner (`react-native-vision-camera`) | Mobile | `4._barcode_scanner_live_cart` | `products` | — | P1 |
| Flashlight toggle & manual barcode entry | Mobile | `4._barcode_scanner_live_cart` | — | — | P1 |
| Scan confirmation toast + haptic/sound feedback | Mobile | `4._barcode_scanner_live_cart` | — | — | P1 |
| Live Cart bottom sheet with `- / +` qty steppers & live total | Mobile | `4._barcode_scanner_live_cart` | local WatermelonDB | — | P1 |
| Inline discount edit (permission-gated) | Mobile | `4._barcode_scanner_live_cart` | `invoices`, `shop_members` | — | P1 |
| **Quick Add Item Modal** (loose/no-barcode: Sugar, Dal, Rice, numeric price, `0.5 kg`/`1 kg`/`1`/`2`/`5`) | Mobile | `5._quick_add_item_modal` | `invoice_items` (`product_id=NULL` allowed) | — | P1 |
| Offline-first bill creation (`client_sync_id` UUID) | Mobile, Backend | `4`, `6` | `invoices` | `monthly_bills_limit` | P1 |
| Delta Sync (`POST /sync/push`, `GET /sync/pull?since=`) | Mobile, Backend | — | `products`, `invoices`, `stock_movements` | — | P1 |

---

## 3. Checkout, Payments, Smart JSON QR & Sharing

| Feature | Platform | UI Screen | DB Tables | Feature Flag | Phase |
|---|---|---|---|---|---|
| Bill Ready summary (`Invoice #`, item count, total) | Mobile | `6._checkout_smart_invoice_qr` | `invoices`, `invoice_items` | — | P1 |
| **Dynamic UPI Payment QR** (`upi://pay?...`) | Mobile, Web | `6._checkout_smart_invoice_qr` | `shops.upi_id`, `invoices` | — | P1 |
| Payment Mode toggle (`UPI`, `Cash`, `Udhar`, `Mixed` in DB) | Mobile | `6._checkout_smart_invoice_qr` | `invoices.payment_mode` | — | P1 |
| **Smart JSON Invoice QR** (hybrid `inline_json` / `hybrid_url`, AES-256 encrypted) | Mobile, Backend | `6._checkout_smart_invoice_qr` | `invoice_qr_tokens` | `smart_json_qr` | P2 |
| App-less public camera web preview (`https://bahihisab.com/i/<short_token>`) | Web, Backend | — | `invoice_qr_tokens` | `smart_json_qr` | P2 |
| **Scan External/Supplier Invoice QR** (camera + gallery import → auto-fill inventory) | Mobile, Backend | `15._scan_external_invoice_qr` | `purchases`, `purchase_items`, `invoice_qr_tokens` | `smart_json_qr` | P2 |
| Mark Paid & New Bill loop | Mobile | `6._checkout_smart_invoice_qr` | `invoices` | — | P1 |
| Share bill on WhatsApp (`wa.me` / PDF / image) | Mobile | `6._checkout_smart_invoice_qr` | `invoices` | — | P1 |
| Bluetooth Thermal Printing (`58mm` / `80mm` ESC/POS) | Mobile | `6`, `14` | `shops.invoice_config_json` | — | P2 |
| Download Bill PDF | Mobile, Web | `6._checkout_smart_invoice_qr` | `invoices` | — | P1 |
| Share UPI QR Poster | Mobile | `3` (from `code.md`) | `shops.upi_id` | — | P1 |

---

## 4. Product Master, Purchases (OCR) & Inventory Control

| Feature | Platform | UI Screen | DB Tables | Feature Flag | Phase |
|---|---|---|---|---|---|
| Inventory Hub with search, inline scan, counts & filter chips | Mobile, Web | `8._products_inventory_hub` | `products`, `product_batches` | — | P1 |
| Smart Add Product — Manual entry with vertical-adaptive fields | Mobile, Web | `7._smart_add_product` | `products`, `product_batches` | — | P1 |
| Barcode API lookup auto-fill (`global_products` + external API) | Mobile, Web, Backend | `7._smart_add_product` | `global_products`, `products` | — | P1 |
| Bulk Excel/CSV product import | Web (primary), Mobile | `14` (links to web) | `products`, `import_jobs` | `excel_bulk_import` | P1 |
| Loose / weight-based product toggle (`kg/g/ltr/pcs/box/meter`) | Mobile, Web | `7._smart_add_product` | `products.is_loose_item`, `unit` | — | P1 |
| Custom Barcode/QR Sticker Generator for loose/local items | Mobile, Web | `14` (`code.md`) | `products` | — | P2 |
| **Purchase Bill Photo Scan (AI/OCR)** (capture/retake → extract supplier, invoice no., date, items, buy price, MRP, batch, expiry → review/edit → confirm & auto-update stock) | Mobile, Backend, Worker | `5._purchase_bill_photo_scan` | `purchases`, `purchase_items`, `product_batches`, `stock_movements` | `ocr_purchase_scan` | P2 |
| **Low Stock List** (`qty <= low_stock_threshold`) | Mobile, Web | `8`, `9._expiring_soon_out_of_stock` | `products` | — | P1/P2 |
| **Out of Stock List** (`qty == 0`) with Restock action | Mobile, Web | `8`, `9._expiring_soon_out_of_stock` | `products` | — | P2 |
| **Expiring Soon List** (7/15/30-day alerts) with `Mark Discount` & `Move to Waste` actions | Mobile, Web | `8`, `9._expiring_soon_out_of_stock` | `product_batches` | `expiry_alerts` | P2 |
| **Damaged / Waste Stock Log** (search/scan, reason: `expired`/`damaged`/`leaked`/`other`, qty, auto loss ₹, note, optional photo proof) | Mobile, Backend | `10._damaged_waste_stock_entry` | `waste_logs`, `stock_movements`, `products`, `product_batches` | — | P2 |
| Immutable Stock Movement Ledger (audit trail for every `+/-`) | Backend | — | `stock_movements` | — | P1 |

---

## 5. Invoice Designer, Reports & Analytics

| Feature | Platform | UI Screen | DB Tables | Feature Flag | Phase |
|---|---|---|---|---|---|
| **Invoice Designer** with live preview | Mobile, Web | `12._invoice_designer` | `shops.invoice_config_json` | `custom_invoice_designer` | P2 |
| Template presets: `Thermal 58mm`, `Standard A4`, `Minimal` (`80mm` & WhatsApp compact in PRD) | Mobile, Web | `12._invoice_designer` | `shops.invoice_config_json` | `custom_invoice_designer` | P2 |
| Element toggles: Shop Logo, GSTIN, Customer Phone, Smart JSON QR, UPI Payment QR | Mobile, Web | `12._invoice_designer` | `shops.invoice_config_json` | `custom_invoice_designer` | P2 |
| Accent color picker & custom footer message | Mobile, Web | `12._invoice_designer` | `shops.invoice_config_json` | `custom_invoice_designer` | P2 |
| Daily/Weekly/Monthly Sales & Bills summary | Mobile, Web | `11._reports_analytics` | `invoices` | — | P1 |
| 7-day sales bar chart (today highlighted `#A3E635`, % vs last week) | Mobile, Web | `11._reports_analytics` | `invoices` | — | P1 |
| Payment split breakdown (`UPI` / `Cash` / `Udhar`) | Mobile, Web | `11._reports_analytics` | `invoices` | — | P1 |
| Net Profit, Purchase Bills total & Waste Loss KPIs | Mobile, Web | `11._reports_analytics` | `invoices`, `invoice_items`, `purchases`, `waste_logs` | — | P2 |
| Drill-down reports: Low Stock & Reorder, Expiry & Waste Loss, Top Selling Products | Mobile, Web | `11._reports_analytics` | `products`, `product_batches`, `waste_logs`, `invoice_items` | — | P2 |
| GST summary & Export Report (`PDF` / `Excel`) | Mobile, Web | `11._reports_analytics` | reports service | — | P1/P2 |

---

## 6. Team, RBAC & Ecosystem Integrations

| Feature | Platform | UI Screen | DB Tables | Feature Flag | Phase |
|---|---|---|---|---|---|
| Multi-role staff invite via mobile OTP | Mobile, Web | `13._team_multi_role_management` | `users`, `shop_members` | `max_team_members` | P3 |
| 5 Roles: `Owner`, `Manager`, `Cashier`, `Stock Manager`, `Accountant` | Mobile, Web, Backend | `13._team_multi_role_management` | `shop_members.role` | `max_team_members` | P3 |
| Granular permission toggles (`can_edit_price`, `can_delete_bill`, `can_give_discount`, `can_view_profit`) | Mobile, Web, Backend | `13._team_multi_role_management` | `shop_members.permissions_json` | `max_team_members` | P3 |
| Role permissions summary matrix | Mobile | `13._team_multi_role_management` | — | — | P3 |
| **Link with BahiPen** (teaser card in P1; webhook sync in P3) | Mobile, Backend | `14._shop_settings_preferences` | `integration_outbox` | — | P3 |
| ERP Export/Connectors (`Tally`, `Marg` JSON APIs) | Backend, Web | `6`, `15` | `integration_outbox`, `invoice_qr_tokens` | — | P3 |

---

## 7. Subscription & Plan Engine

| Feature | Platform | DB Tables | Phase |
|---|---|---|---|
| Plans CRUD (`free`, `starter`, `pro`, `enterprise`) | Admin, Backend | `plans` | P1 |
| Multi-duration price matrix (`0, 1, 3, 6, 9, 12` months, base, discount %, final, effective monthly, GST %) | Admin, Backend | `plan_prices` | P1 |
| Feature flag & numeric limit matrix (`NULL` = unlimited) | Admin, Backend | `features`, `plan_features` | P1 |
| Subscription lifecycle (`active`, `expired`, `cancelled`, `queued`, `grace_period`) | Backend | `shop_subscriptions` | P1 |
| Online payments (`Razorpay` / `Cashfree`) + manual recording | Backend, Admin | `subscription_payments` | P1 |
| Monthly usage counter & `403 Upgrade Required` middleware | Backend | `shop_usage_counters` | P1 |
| Promo codes & coupons (`percent` / `flat`, `min_duration_months`, `max_uses`) | Admin, Backend | `coupons` | P2 |

---

## 8. Super Admin Portal (`admin.bahihisab.com`)

| Module | Key Features | DB Tables | Phase |
|---|---|---|---|
| **1. Executive Overview** | KPI cards (Total Shops, DAU, Paid Subs, MRR, Bills Today, Pending OCR), Revenue/Signup/Business-Type/Duration charts, Alerts panel | `shops`, `shop_subscriptions`, `invoices`, `purchases`, `integration_outbox` | P1 |
| **2. Shops & Tenants** | Search/filter table, detail drawer, usage meters, manual assign/extend plan, reset counter, suspend/unsuspend, audit trail | `shops`, `shop_subscriptions`, `shop_usage_counters`, `admin_audit_logs` | P1 |
| **3. Plans, Pricing & Coupons** | Plan manager, `0/1/3/6/9/12`M matrix, feature flag toggles, promo codes | `plans`, `plan_prices`, `features`, `plan_features`, `coupons` | P1 (Coupons P2) |
| **4. Payments, GST & Refunds** | Gateway txn log, manual offline payments, B2B GST invoice PDF generator, refunds/reconcile | `subscription_payments` | P1 (GST PDF/Refund P3) |
| **5. Global Master Barcode Catalog** | Verified `global_products` DB, crowd-sourced pending review queue (Approve/Edit/Merge), bulk Excel/CSV import | `global_products` | P2 |
| **6. OCR Purchase Bill Monitor** | OCR job status/confidence table, side-by-side image vs JSON debugger, 1-click retry | `purchases` | P2 |
| **7. Business-Type Templates** | Default enabled modules & mandatory/optional field config per vertical | `system_settings` | P2 |
| **8. Smart QR & BahiPen Monitor** | `integration_outbox` queue viewer, manual retry/purge, QR decode health & schema version | `integration_outbox`, `invoice_qr_tokens` | P3 |
| **9. Support, Broadcasts & Version Control** | Targeted in-app banners, force-update `min_supported_version`, maintenance mode, ticket inbox | `system_settings`, existing `app_versions` & `contacts` | P2/P3 |
| **10. Security & Audit Logs** | Isolated `admin_users`, internal RBAC (`super_admin`, `support`, `finance`, `catalog_manager`), immutable audit logs, 2FA/OTP | `admin_users`, `admin_audit_logs` | P1 |
