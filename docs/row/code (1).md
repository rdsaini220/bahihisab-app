# BahiHisab — BRD, PRD & Product Specification Document

**Version:** 1.0 (MVP + Phase 2 Blueprint)  
**Product Name:** BahiHisab (`bahihisab.com`)  
**Platform:** Mobile App (Android/iOS via React Native Expo) + Web Dashboard (Next.js)  
**Brand Theme:** Groww-inspired Light Mode (`#023325` Dark Green, `#00af66` Emerald, `#A3E635` Neon Green, `#FFFFFF` Background, `Inter` font)  
**Future Ecosystem Link:** Standalone now; plug-and-play integration with **BahiPen** in Phase 2.

---

# PART 1: Business Requirements Document (BRD)

## 1.1 Executive Summary
Indian small and medium retail shops (Kirana, Medical/Pharmacy, Garments, Hardware, General Stores) currently rely on paper bills, manual registers, or expensive, complex desktop POS systems. **BahiHisab** delivers a DMart/Reliance-style **scan-and-bill experience** on a normal smartphone paired with a clean web dashboard. It removes hardware barriers, simplifies inventory and expiry tracking, and introduces **Smart JSON Invoice QR codes** so bills can be scanned and auto-filled across accounting/ERP systems.

## 1.2 Business Objectives
- **Fast Onboarding:** Enable a non-technical shopkeeper to start billing in under 2 minutes with zero extra hardware.
- **Speed & Accuracy:** Reduce average checkout time using camera barcode scanning and OCR purchase bill auto-fill.
- **Loss Reduction:** Minimize inventory losses via separate **Low Stock**, **Expiring Soon**, **Out of Stock**, and **Waste/Damage** tracking.
- **Interoperability:** Standardize billing data via encrypted/structured **Smart Invoice QR (JSON)** to integrate with Tally, Marg, and BahiPen.
- **Scalable Revenue:** Operate on a freemium SaaS model with affordable monthly tiers for growing stores.

## 1.3 Target Users & Business Verticals
| Business Type | Dynamic Modules Enabled |
|---|---|
| **Kirana / Grocery** | Loose items (Quick Add), Weight units (`kg/g/L`), Expiry dates, Low-stock alerts |
| **Medical / Pharmacy** | Batch Number, Expiry alerts, Salt/Composition field, Schedule warnings |
| **Garments / Apparel** | Size, Color, and Variant matrix |
| **Hardware / Electrical** | Box/Piece/Meter units, Bulk rate tiers |
| **General Store** | Standard Barcode/QR billing, Fast cart, Basic stock |

## 1.4 Success Metrics (KPIs)
- **Activation:** % of signups generating their first bill within 24 hours.
- **Checkout Speed:** Average time from first scan to bill generation (target: < 20–30 seconds for 5 items).
- **Retention:** Weekly Active Shops (WAS) generating > 15 bills/week.
- **Data Quality:** % of products added via Barcode API, Excel, or OCR Purchase Scan vs. manual typing.

## 1.5 Monetization Model
- **Free Tier:** Up to ~150–200 bills/month, basic inventory, 1 user (Owner), standard UPI QR & WhatsApp sharing.
- **Pro Plan (approx. ₹199–₹499/month):** Unlimited bills, OCR purchase bill scanning, Smart JSON Invoice QR, custom invoice designer, multi-role team (up to 5 members), thermal printing, GST & Profit/Loss reports.
- **Enterprise / Add-ons:** API usage fees for ERP connectors (Tally/Marg), extra team seats, hardware bundles (Bluetooth thermal printer + barcode label rolls).

---

# PART 2: Product Requirements Document (PRD)

## 2.1 User Roles & Permissions (Multi-Role Access)
A single business account can invite multiple staff members using mobile number OTP:

| Role | Billing & Scan | Inventory & Stock | Purchase OCR | Waste/Damage | Reports & Profit | Settings & Team |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Owner** | Full | Full | Full | Full | Full | Full |
| **Manager** | Full | Full | Full | Full | Limited (No Margin) | No |
| **Cashier** | Full (No Delete) | View Only | No | No | Today's Sales Only | No |
| **Stock Manager** | No | Full | Full | Full | Stock Reports Only | No |
| **Accountant** | View Only | View Only | View Only | View Only | Full | No |

*Custom granular toggles per user:* `Can Edit Prices`, `Can Delete/Void Bills`, `Can Give Discounts`, `Can View Profit Margins`.

---

## 2.2 Detailed Feature Specifications

### Module A: Onboarding & Dynamic Business Setup
- **Auth:** Mobile number + OTP login (`mobile_number` acts as the universal identifier for future BahiPen linking).
- **Setup Form:** Shop Name, Business Type selection (dynamically toggles product & billing fields), optional GSTIN, optional UPI ID (for zero-commission dynamic payment QR).

### Module B: Fast Billing & Camera Scanner (Mobile Core)
- **Live Camera Barcode/QR Scanner:** Powered by `react-native-vision-camera` for rapid continuous scanning with haptic/sound feedback and flashlight toggle.
- **Live Cart Bottom Sheet:** Instant quantity steppers (`- / +`), inline discount edit (if permitted), and total calculation.
- **Quick Add (No Barcode / Loose Items):** One-tap loose item chips (Sugar, Dal, Rice, etc.) with large numeric price keypad and weight pills (`0.5 kg`, `1 kg`, `1 pc`, `2 pcs`).
- **Offline-First Billing:** Bills save locally (e.g., WatermelonDB) when internet is down and auto-sync to PostgreSQL when back online.

### Module C: Purchase Bill Photo Scan (AI/OCR Auto-Fill)
- **Workflow:** Shopkeeper clicks a photo of a supplier paper invoice → backend AI/OCR extracts structured JSON → preview screen displays Supplier Name, Invoice No., Date, Total, and Line Items (Name, Qty, Purchase Price, MRP, Expiry/Batch).
- **Review & Commit:** User checks/edits extracted rows and taps **Save Purchase & Update Stock**, automatically incrementing inventory and logging supplier purchase cost.

### Module D: Smart Invoice QR Code (Full JSON Auto-Fill)
- **Dual QR Tabs on Checkout:**
  1. **UPI Payment QR:** Standard `upi://pay?...` dynamic QR for GPay/PhonePe/Paytm.
  2. **Smart Invoice QR:** Structured JSON payload representing the invoice.
- **QR Size & Security Strategy:**
  - *Small Invoices:* Compressed JSON directly inside QR (if within safe QR byte capacity).
  - *Large Invoices:* Hybrid model — QR stores a secure URL/ID pointing to the encrypted invoice JSON payload stored in cloud DB (with AES-256 encryption where required for authorized app/ERP scans).
  - *App-less Camera Fallback:* Deep link opens a clean web preview if scanned with a normal phone camera.
- **External Invoice Scanner:** Dedicated screen to scan any BahiHisab Smart Invoice QR to auto-fill a Purchase Entry form or export JSON to **Tally / Marg**.

### Module E: Product Master & Inventory Management
- **3 Ways to Add Products:**
  1. **Manual Entry** (with dynamic fields based on business type).
  2. **Barcode Scan API Lookup** (auto-fills product name/brand/image from shared/external barcode database).
  3. **Bulk Excel/CSV Import** (via Web Dashboard or Mobile).
- **Custom Barcode/QR Sticker Generator:** Generate printable labels for local/loose items without manufacturer barcodes.
- **Dedicated Inventory Lists:**
  - **All Products** (searchable by name or barcode).
  - **Low Stock List** (items below configured threshold).
  - **Out of Stock List** (`qty == 0`).
  - **Expiring Soon List** (color-coded alerts: e.g., within 7, 15, or 30 days, with quick actions to *Apply Discount* or *Mark Waste*).
  - **Waste / Damaged Stock Log** (record quantity, reason: *Expired / Damaged / Leaked / Other*, optional photo proof, and automatic monthly loss calculation).

### Module F: Custom Invoice Designer
- **Template Presets:** `Thermal 58mm/80mm`, `A4 GST Invoice`, `Compact WhatsApp Image/PDF`.
- **Customization Options:** Brand accent color, Shop Logo toggle, GST breakdown toggle, Smart JSON QR toggle, UPI QR toggle, custom Footer Thank-You note, Terms & Conditions.
- **Output Channels:** WhatsApp share (`wa.me` / PDF), Bluetooth ESC/POS thermal printer, direct PDF download.

### Module G: Basic Reports & Analytics
- **Sales Summary:** Daily / Weekly / Monthly totals, total bills, payment mode split (UPI vs. Cash vs. Udhar).
- **Profit & Margin Overview:** Estimated gross/net profit (`Selling Price - Purchase Price - Waste Loss`).
- **Stock & Expiry Reports:** Low-stock reorder list, Expiring soon value-at-risk report, Monthly waste loss summary.
- **Top Selling Items:** Fast-moving vs. slow-moving product list.
- **Export:** One-tap PDF / Excel download.

### Module H: Web Dashboard (`bahihisab.com`)
- Clean Next.js + Tailwind CSS + shadcn/ui dashboard for owners/accountants.
- Features: Bulk Excel/CSV product upload, full inventory management, supplier purchase logs, multi-role team management, invoice designer, barcode sticker PDF printing, and detailed analytics exports.

---

# PART 3: Technical Architecture & Database Blueprint

## 3.1 Recommended Tech Stack
- **Monorepo:** Turborepo + `uv` workspace (`apps/mobile`, `apps/web`, `apps/api`, `packages/db`, `packages/common`).
- **Mobile App:** React Native (Expo), NativeWind / Tailwind, `react-native-vision-camera`, WatermelonDB (offline-first).
- **Web Dashboard:** Next.js (App Router), Tailwind CSS, shadcn/ui, TanStack Table.
- **Backend API:** FastAPI (Python) or NestJS — REST APIs + dual integration endpoints for ERP/Tally/Marg JSON sync & OCR image-to-JSON processing.
- **Database:** PostgreSQL (isolated DB for BahiHisab; **UUID primary keys** everywhere).
- **Cache & Queues:** Redis (fast product search caching, OCR job queues, rate limiting).
- **Storage:** S3-compatible object storage (purchase bill photos, waste photos, invoice PDFs, product images).

## 3.2 Core Database Tables (Simplified Schema)
- `shops` (`id UUID`, `name`, `business_type`, `gstin`, `upi_id`, `owner_id`, `invoice_config_json`, `created_at`)
- `users` (`id UUID`, `mobile_number UNIQUE`, `name`, `created_at`)
- `shop_members` (`id UUID`, `shop_id`, `user_id`, `role`, `permissions_json`, `status`)
- `products` (`id UUID`, `shop_id`, `barcode`, `name`, `unit`, `purchase_price`, `selling_price`, `mrp`, `stock_qty`, `low_stock_threshold`, `metadata_json` — holds batch/expiry/size/color)
- `invoices` (`id UUID`, `shop_id`, `invoice_number`, `created_by`, `customer_phone`, `total_amount`, `payment_mode`, `status`, `qr_payload_hash`, `created_at`)
- `invoice_items` (`id UUID`, `invoice_id`, `product_id`, `name_snapshot`, `qty`, `unit_price`, `tax_amount`, `total`)
- `purchases` (`id UUID`, `shop_id`, `supplier_name`, `invoice_no`, `total_amount`, `bill_image_url`, `ocr_raw_json`, `created_at`)
- `waste_logs` (`id UUID`, `shop_id`, `product_id`, `qty`, `reason`, `loss_amount`, `photo_url`, `note`, `created_by`, `created_at`)

## 3.3 Future BahiPen Integration Strategy (Phase 2)
To keep BahiHisab independent today while enabling effortless BahiPen syncing later:
1. **Shared Identity Key:** Use `mobile_number` across both apps for one-tap *"Link with BahiPen"* authorization.
2. **UUID Everywhere:** Prevents primary key collisions during future syncs.
3. **Standardized Event Webhook:** On every saved invoice, purchase, or waste entry, structure an internal JSON event (`date`, `type: sale/purchase/waste`, `amount`, `payment_mode`, `customer_phone`). Later, BahiPen simply subscribes to this webhook to auto-post income, expenses, and customer udhar into the user's ledger.

---

# PART 4: Phased Execution Roadmap

1. **Phase 1 — Core MVP (Weeks 1–4):**
   - Auth + Business Type Setup
   - Product Add (Manual + Barcode Scan + Bulk Excel on Web)
   - Fast Camera Billing + Dynamic UPI QR + WhatsApp Bill Share
   - Offline local storage + Basic Daily Sales Report
2. **Phase 2 — Smart Features (Weeks 5–8):**
   - Purchase Bill OCR Auto-Fill
   - Smart JSON Invoice QR + External Invoice Scanner
   - Dedicated Lists: Low Stock, Out of Stock, Expiring Soon, Waste/Damage
   - Custom Invoice Designer + Bluetooth Thermal Printing
3. **Phase 3 — Scale & Ecosystem (Weeks 9–12):**
   - Multi-Role Team Management with custom permissions
   - **BahiPen** Ledger Integration (webhook auto-sync)
   - ERP Connectors (Tally / Marg JSON & API endpoints)
