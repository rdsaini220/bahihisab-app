# BahiHisab — Business Requirements Document (BRD)

**Version:** 1.0 (Consolidated Baseline)  
**Product:** BahiHisab (`bahihisab.com`) & BahiHisab Super Admin (`admin.bahihisab.com`)  
**Platforms:** Mobile App (Android/iOS — React Native Expo) • Shop Web Dashboard (Next.js) • Super Admin Portal (Next.js) • Backend API & Workers (FastAPI + PostgreSQL + Redis)  
**Ecosystem:** Standalone MVP with Phase 2 event-driven integration for **BahiPen**, **Tally**, and **Marg**

---

## 1. Executive Summary

Indian small and medium retail businesses (Kirana/Grocery, Medical/Pharmacy, Garments/Apparel, Hardware/Electrical, General Stores) rely heavily on paper bills, manual registers, or costly desktop POS setups. **BahiHisab** delivers a fast, smartphone-first Scan & Bill POS coupled with inventory/expiry control, AI OCR purchase bill digitization, **Smart JSON Invoice QR**, and a multi-tenant SaaS subscription platform controlled from a zero-code Super Admin portal.

---

## 2. Business Objectives

### 2.1 Shopkeeper / Customer-Side Objectives
| ID | Objective | Business Outcome |
|---|---|---|
| BO-01 | **Sub-2-Minute Onboarding** | Zero extra hardware; shopkeeper signs up via mobile OTP and generates first bill in under 2 minutes. |
| BO-02 | **Faster, Error-Free Checkout** | Camera barcode scanning + Quick Add loose items reduces average 5-item checkout time to < 20–30 seconds. |
| BO-03 | **Zero-Friction Stock In** | Reduce manual typing via 3 methods: Barcode API lookup, Web Excel/CSV bulk upload, and AI OCR purchase bill scan. |
| BO-04 | **Inventory Loss Reduction** | Dedicated tracking for Low Stock, Out of Stock, Expiring Soon, and Waste/Damaged goods lowers shrinkage and expiry losses. |
| BO-05 | **Interoperable Digital Invoices** | Smart JSON Invoice QR enables instant auto-fill across BahiHisab, Tally, Marg, and BahiPen. |
| BO-06 | **Direct Zero-Commission Payments** | Dynamic `upi://pay?...` QR lets customers pay directly into the shop's bank account via GPay/PhonePe/Paytm. |
| BO-07 | **Offline Business Continuity** | Local-first billing ensures sales never stop during poor shop connectivity. |

### 2.2 Platform / Admin-Side Objectives
| ID | Objective | Business Outcome |
|---|---|---|
| BO-08 | **Zero-Code Monetization Control** | Launch/edit plans (`Free`, `Starter`, `Pro`, `Enterprise`), durations (`0, 1, 3, 6, 9, 12` months), discounts, coupons, and feature flags without code deploys. |
| BO-09 | **Fast Support Resolution** | One-click trial extension, plan override, usage counter reset, OCR job retry, and outbox sync retry from Admin UI. |
| BO-10 | **Compounding Catalog Moat** | Review, approve, and merge crowd-sourced barcodes into a shared `global_products` catalog for instant auto-fill across all shops. |
| BO-11 | **Revenue & Compliance Visibility** | Centralized tracking of MRR, ARR, churn, GST (18%) collection, B2B GST subscription invoices, failed webhooks, and refunds. |
| BO-12 | **Operational Safety** | Immutable `admin_audit_logs`, separate `admin_users` auth, force-update app version control, and maintenance mode toggle. |

---

## 3. Target Market & Business Verticals

| Vertical | `business_type` | Primary Users | Dynamic Modules & Fields Enabled |
|---|---|---|---|
| **Kirana / Grocery** | `kirana` | Neighborhood grocery & provision stores | Loose items (`Quick Add`), weight units (`kg/g/L`), expiry dates, batch numbers, low-stock alerts |
| **Medical / Pharmacy** | `medical` | Chemists & pharmacies | Batch Number, Expiry alerts, Salt/Composition field, Schedule warnings |
| **Garments / Apparel** | `garments` | Clothing & textile shops | Size, Color, and Variant matrix |
| **Hardware / Electrical** | `hardware` | Hardware, plumbing & electrical shops | Box/Piece/Meter units, bulk rate tiers |
| **General Store** | `general` | Stationery, gift, cosmetics & mixed retail | Standard Barcode/QR billing, fast cart, basic stock |

**Hardware Requirement for Shopkeeper:**
- **Required:** Any standard Android/iOS smartphone with a camera.
- **Optional:** Bluetooth ESC/POS thermal printer (58mm/80mm, ~₹1,500–₹2,500) and barcode sticker label rolls.

---

## 4. Stakeholders & User Personas

| Stakeholder | Role | Primary Need |
|---|---|---|
| **Shop Owner** | Buyer & primary decision-maker | Fast billing, real-time daily sales/profit, loss prevention, staff control |
| **Cashier / Billing Staff** | High-frequency mobile user | Instant scan, quick add, UPI/Cash/Udhar checkout, zero complexity |
| **Stock / Inventory Manager** | Catalog & purchase user | OCR purchase scan, barcode add, expiry/low-stock/waste tracking |
| **Shop Accountant** | Reports & compliance user | Sales, GST, purchase bills, profit/loss & Excel/PDF exports |
| **Founders / Super Admin** | Platform owners | Full governance, pricing, analytics, system health, bans/overrides |
| **Support Agent** | Operations team | Shop lookup, trial extension, OCR/sync retry, tickets |
| **Finance / Accounts Team** | Revenue operations | Payment reconciliation, GST invoices, refunds, manual offline deals |
| **Catalog Manager** | Data quality team | Crowd-sourced `global_products` verification, merges & bulk uploads |

---

## 5. Business Scope

### 5.1 In Scope (Phased)
- **Phase 1 (Core MVP):** Mobile OTP login, Business-type setup, Product Add (Manual + Barcode lookup + Web Excel bulk upload), Fast Camera Scanner & Live Cart, Quick Add loose items, Dynamic UPI QR + Cash + Udhar checkout, WhatsApp bill share, Offline-first local billing + delta sync, Basic Daily Sales & Hisab report, Admin Phase 1 (Dashboard, Shops, Plans/Pricing/Feature Flags, Payments, Audit Logs).
- **Phase 2 (Smart Features & Growth):** Purchase Bill Photo AI/OCR auto-fill, Smart JSON Invoice QR (hybrid inline/URL encrypted model) + External Invoice QR Scanner, Dedicated Stock Alerts (`Expiring Soon`, `Out of Stock`, `Low Stock`), Waste/Damaged Stock Log, Custom Invoice Designer + Bluetooth Thermal Printing, Admin Phase 2 (Global Master Barcode Catalog & Review Queue, OCR Debug Viewer & Retry, Coupons & Broadcast Banners).
- **Phase 3 (Scale & Ecosystem):** Multi-Role Team Management with granular permission toggles, **BahiPen** Ledger auto-sync via `integration_outbox`, ERP Connectors (Tally/Marg JSON & APIs), Admin Phase 3 (Outbox Monitor, B2B GST Invoice PDF auto-generator, Refund automation, Force Update & Maintenance Mode).

### 5.2 Out of Scope (Initial Launch)
- Direct payment gateway settlement for customer-to-shop bills (customers pay directly via shop's UPI ID to keep zero commission initially).
- Deep full double-entry accounting / personal expense ledger inside BahiHisab (handled by **BahiPen** integration in Phase 2/3).
- Built-in online marketplace / hyperlocal consumer delivery storefront.
- Complex multi-branch central warehouse transfers (consider post-Phase 3).

---

## 6. Monetization & Subscription Business Rules

### 6.1 Tier Structure (Indicative)
| Tier | Code | Indicative Pricing | Key Value |
|---|---|---|---|
| **Free** | `free` | ₹0 (Lifetime, `duration_months=0`) | ~150–200 bills/month, 1 user (Owner), basic inventory, UPI QR & WhatsApp share |
| **Starter** | `starter` | Admin-configured (`1/3/6/9/12`M) | Higher bill cap, Excel bulk import, expiry alerts, up to 3 team members |
| **Pro** | `pro` | ~₹199–₹499/mo (Admin-configured) | Unlimited bills, OCR purchase bill scan, Smart JSON Invoice QR, custom invoice designer, up to 5–10 team members, thermal printing, GST & Profit/Loss reports |
| **Enterprise** | `enterprise` | Custom / Add-ons | ERP connector APIs (Tally/Marg), extra team seats, hardware bundles |

### 6.2 Duration & Pricing Rules
- Supported durations per plan: **`0` (Free), `1`, `3`, `6`, `9`, and `12` months**.
- Prices store `base_price`, `discount_percent`, `final_price` (excl. GST), auto-calculated `effective_monthly`, and `gst_percent` (default `18.00%`).
- **Price Snapshot Rule:** `shop_subscriptions` snapshots `amount_paid` and `gst_amount` at purchase time so future plan price edits never alter historical records.
- **Advance Renewal / Queuing Rule:** If an active shop recharges early, the new subscription starts at `current.ends_at` with `status='queued'` and auto-activates when the current plan expires.
- **Graceful Expiry Fallback:** When `ends_at < NOW()`, background job marks subscription `expired` and falls back to **Free** limits. **Shop data is never deleted** — only paid features lock.
- **Gateways:** Razorpay / Cashfree / UPI online + `manual` recording by Finance Admin for offline deals.
- **Coupons:** Percent or flat discount codes with `min_duration_months`, `max_uses`, and validity window.

---

## 7. Key Performance Indicators (KPIs)

### 7.1 Product KPIs
| KPI | Definition | Initial Target |
|---|---|---|
| **Activation Rate** | % of new signups generating their first bill within 24 hours | Track from Day 1 |
| **Checkout Speed** | Median time from first barcode scan to bill generation (5 items) | **< 20–30 seconds** |
| **Barcode Lookup Latency** | Local/Redis barcode lookup speed during live scan | **< 5 ms** (DB index target) |
| **Retention (WAS)** | Weekly Active Shops generating > 15 bills/week | Pilot benchmark |
| **Catalog Automation Rate** | % of products added via Barcode API / Excel / OCR vs manual typing | Maximize |

### 7.2 Admin & Business KPIs
- Free-to-Paid conversion rate & renewal rate across `1/3/6/9/12` month mix
- MRR, ARR, churn rate, GST collection, failed payment recovery rate
- Average support ticket resolution time
- OCR purchase bill success rate vs manual fallback rate
- Active shops using **Smart JSON Invoice QR** & **BahiPen** sync

---

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **OCR accuracy errors on handwritten/blurry bills** | Wrong stock/cost data | Mandatory human review/confirm screen before updating stock; side-by-side Admin OCR debug view; retry & manual fallback. |
| **Large invoices exceeding QR byte capacity** | Unscannable QR codes | Hybrid model: `inline_json` for small bills (≤5–8 items), `hybrid_url` with encrypted payload in `invoice_qr_tokens` for larger bills. |
| **Duplicate bills during offline sync** | Wrong sales/stock totals | Unique `(shop_id, client_sync_id)` constraint and idempotent `POST /sync/push`. |
| **Non-technical user drop-off** | Low activation | Pilot with 3–5 local shops (kirana/stationery) in Phase 2 testing; large touch targets + English/Hinglish labels. |
| **Multi-tenant data leak between shops** | Critical trust/security failure | Enforce `shop_id` isolation in every query from JWT claims; zero-trust RBAC middleware. |
| **Subscription price/limit changes breaking UX** | Billing disputes | Snapshot prices on `shop_subscriptions`; soft-lock paid features only on expiry; never hide/delete user data. |
| **Hardware fragmentation (Android cameras/printers)** | Slow scan / failed print | Use `react-native-vision-camera` + flashlight toggle + manual barcode entry fallback + ESC/POS standard commands. |

---

## 9. Assumptions & Dependencies
- SMS OTP provider (MSG91 already integrated in monorepo) for reliable Indian `+91` OTP delivery.
- S3/R2/GCS durable object storage for bill photos, waste proofs, product thumbnails, and PDFs.
- Vision/OCR LLM provider (Groq/OpenAI/Gemini) for supplier bill extraction.
- Razorpay or Cashfree merchant account for subscription billing & B2B GST invoicing.
- Existing `bahihisab-monorepo` infrastructure (FastAPI, SQLModel/SQLAlchemy Async, Alembic, Redis, worker-app, admin-web) is leveraged to accelerate delivery.
