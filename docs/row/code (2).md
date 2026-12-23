# BahiHisab — Admin Portal BRD, PRD & Technical Requirements

**Version:** 1.0  
**Portal Name:** BahiHisab Super Admin (`admin.bahihisab.com`)  
**Tech Stack:** Next.js (App Router) + Tailwind CSS + shadcn/ui + TanStack Table | FastAPI (`apps/api-admin`) | PostgreSQL + Redis  
**Theme:** Clean Light-Mode (`#FFFFFF` background, `#023325` Dark Green, `#00af66` Emerald, `#A3E635` Neon Green, `Inter` font)  
**Target Users:** Founders, Operations Team, Customer Support, Finance/Accounts, Tech Admins

---

# PART 1: Business Requirements Document (BRD)

## 1.1 Purpose & Vision
Shopkeepers ko **BahiHisab** app aur web dashboard smooth, fast, aur affordable mile, iske liye backend operations ko bina code deployment ke manage karna zaroori hai. **BahiHisab Admin Portal** ek centralized control room hoga jahan se aap:
- Sabhi shops, users, aur unke subscription plans (Free, 1/3/6/9/12 months) manage kar sakein.
- Dynamic pricing, discounts, promo codes, aur feature limits real-time control kar sakein.
- Global product barcode database aur OCR extraction quality improve kar sakein.
- Payments, GST invoices, refunds, support tickets, aur **BahiPen** sync queues monitor kar sakein.

## 1.2 Business Objectives
- **Zero-Code Plan Control:** Naye plans, seasonal discounts (Diwali/New Year), ya feature limits admin UI se minutes me launch karna.
- **High Retention & Support:** Kisi shop ka OCR fail ho, payment atka ho, ya trial extend karna ho — support team 1 click me resolve kar sake.
- **Shared Catalog Growth:** Har shop jo naya product scan/add karti hai, usko review karke **Global Master Barcode Catalog** me add karna taaki baaki shops ko instant auto-fill mile.
- **Financial & Revenue Visibility:** MRR, ARR, churn rate, GST collection, aur failed payment tracking ek hi screen par.

## 1.3 Key Success Metrics (Admin KPIs)
- Average support ticket resolution time
- OCR purchase bill success rate vs. manual fallback rate
- Free-to-Paid conversion rate & Plan renewal rate (1/3/6/9/12 month mix)
- Active shops using **Smart JSON Invoice QR** & **BahiPen** link

---

# PART 2: Product Requirements Document (PRD)

## 2.1 Admin Roles & Internal RBAC
Admin portal ke liye alag `admin_users` table aur strict permissions honge (normal shop users se bilkul isolated):

| Admin Role | Dashboard & Analytics | Shops & Users | Plans & Pricing | Payments & Refunds | Master Barcode Catalog | Support & System Logs |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Super Admin (Owner)** | Full | Full (Ban/Edit/Impersonate) | Full | Full | Full | Full |
| **Support Agent** | Basic | View + Extend Trial + Reset Sync | View Only | View Only | Edit/Approve | Full Tickets |
| **Finance / Accounts** | Revenue Only | View Only | View Only | Full (GST/Refunds) | No | View Billing Logs |
| **Catalog Manager** | No | No | No | No | Full (Bulk Upload/Merge) | No |

---

## 2.2 Detailed Feature Modules

### Module 1: Executive Overview Dashboard
- **KPI Cards:** Total Shops, Active Today (DAU), Paid Subscriptions, MRR (Monthly Recurring Revenue), Today's Platform Bills Generated, Pending OCR Jobs.
- **Charts:**
  - Revenue trend (Last 7 / 30 / 90 days)
  - New Shop Signups vs. Churn
  - Business Type Split (Kirana vs. Medical vs. Garments vs. Hardware)
  - Plan Duration Mix (Free vs. 1M vs. 3M vs. 6M vs. 9M vs. 12M)
- **Quick Alerts Panel:** Failed Razorpay/Cashfree webhooks, high OCR failure rate, pending `integration_outbox` retries.

### Module 2: Shops & Tenants Management
- **Searchable Data Table:** Filter by Shop Name, Owner Mobile, Business Type, City/State, Active Plan, Expiry Date, Status (`Active`, `Trial`, `Suspended`).
- **Shop Detail Drawer / Page:**
  - Profile info, GSTIN, UPI ID, total bills, total products, staff count (`shop_members`).
  - Usage Meter: Monthly bills used vs. plan limit, OCR scans used vs. limit.
  - **Admin Actions:**
    - *Manually Assign / Upgrade / Extend Plan* (e.g., +7 days free trial for testing shops).
    - *Reset Feature Usage Counter* (support case me).
    - *Suspend / Unsuspend Shop*.
    - *View Audit Trail* (all admin actions logged).

### Module 3: Subscription Plans, Pricing & Feature Flags (No-Code Control)
Directly manages `plans`, `plan_prices`, `features`, and `plan_features` tables:
- **Plan Manager:** Create/edit `Free`, `Starter`, `Pro`, `Enterprise` plans.
- **Multi-Duration Price Matrix:** Edit `base_price`, `discount_percent`, `final_price`, `gst_percent` for **0 (Free), 1, 3, 6, 9, and 12 months**. Auto-calculates `effective_monthly`.
- **Feature Flag Matrix:** Toggle or set numeric limits per plan:
  - `monthly_bills_limit` (e.g., 150 / NULL unlimited)
  - `max_team_members` (e.g., 1 / 3 / 10)
  - `ocr_purchase_scan` (Boolean or monthly quota)
  - `smart_json_qr` (Boolean)
  - `custom_invoice_designer` (Boolean)
  - `excel_bulk_import` (Boolean)
  - `expiry_alerts` (Boolean)
- **Promo Codes & Coupons:** Create coupon codes (e.g., `FIRST100`, `DIWALI20`) with % or flat discount, min duration (e.g., only 6M/12M), expiry date, and max redemptions.

### Module 4: Payments, GST Invoices & Refunds
- **Transactions Table:** Razorpay/Cashfree Order ID, Payment ID, Shop Name, Plan + Duration, Base Amount, GST (18%), Total Paid, Status (`Pending`, `Success`, `Failed`, `Refunded`).
- **Manual Payment Recording:** For offline bank transfer / cash deals with distributors or large shops.
- **B2B GST Invoice Generator:** Auto-generate downloadable GST invoice PDF for subscription fees paid by shops.
- **Refund & Reconcile Actions:** Trigger/track refunds and retry failed webhook verification.

### Module 5: Global Master Barcode & Product Catalog
Aapke app ka sabse bada long-term asset:
- **Master Product DB (`global_products`):** Verified barcode, product name, brand, category, standard unit, MRP, image URL.
- **Crowd-Sourced Review Queue:** Jab koi shop aisa barcode scan/add kare jo global catalog me nahi hai, wo yahan review ke liye aata hai. Catalog Manager 1 click me **Approve / Edit / Merge Duplicate** kar sakta hai.
- **Bulk Excel/CSV Import:** Admin ek baar me hazaron FMCG / medical barcodes upload kar sakta hai.

### Module 6: OCR Purchase Bill Monitor
- **OCR Jobs Table:** Shop Name, Upload Time, Processing Status (`processing`, `extracted`, `failed`, `confirmed`), Confidence Score, Provider used.
- **Side-by-Side Debug View:** Left side par supplier bill photo, right side par extracted JSON — taaki tech team accuracy check karke prompt/model improve kar sake.
- **Retry Button:** Failed OCR job ko 1 click me re-run karein.

### Module 7: Business-Type Module Templates
- Har `business_type` (`kirana`, `medical`, `garments`, `hardware`, `general`) ke liye default **enabled modules** aur **custom fields** config yahan se control hoga (e.g., Medical me `batch_no`, `expiry_date`, `salt_composition` mandatory/optional toggle).

### Module 8: Smart Invoice QR & BahiPen Integration Monitor
- **Outbox Queue Viewer (`integration_outbox`):** Pending, sent, aur failed webhook events dekhna (`bahipen`, `tally`, `marg`).
- **Manual Retry / Purge:** Stuck sync events ko re-trigger karna.
- **QR Decode Health:** Total Smart JSON QR generated vs. scanned count, schema version usage (`v1.0`).

### Module 9: Support, Broadcasts & Announcements
- **In-App Banners / Notices:** Specific plan, business type, ya sabhi shops ke liye top banner push karna (e.g., *"Scheduled maintenance tonight"* ya *"Upgrade to 12M & save 25%"*).
- **App Version Control (Force Update):** Minimum Android/iOS app version set karna (`min_supported_version`, `latest_version`, maintenance mode toggle).
- **Support Ticket / Feedback Inbox:** Users ke bug reports aur feature requests track karna.

### Module 10: Security & Audit Logs
- **Immutable Admin Audit Log:** Har critical action record hoga (`admin_user_id`, `action`, `target_entity`, `old_value_json`, `new_value_json`, `ip_address`, `timestamp`).
- **2FA / OTP Login:** Admin portal par strict IP/session timeout aur TOTP/OTP login.

---

# PART 3: Additional Admin Database Tables (PostgreSQL)

Ye tables aapke existing schema ke saath add hongi:

```sql
-- 1. Internal Admin Users (Separate from shop users)
CREATE TABLE admin_users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(160) UNIQUE NOT NULL,
    name            VARCHAR(120) NOT NULL,
    password_hash   TEXT NOT NULL,
    role            VARCHAR(30) NOT NULL CHECK (
                        role IN ('super_admin', 'support', 'finance', 'catalog_manager')
                    ),
    is_active       BOOLEAN DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Immutable Audit Logs
CREATE TABLE admin_audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id   UUID NOT NULL REFERENCES admin_users(id),
    action          VARCHAR(80) NOT NULL, -- e.g. 'plan.price_updated', 'shop.trial_extended'
    entity_type     VARCHAR(40) NOT NULL, -- 'shop', 'plan_price', 'coupon'
    entity_id       UUID,
    old_value_json  JSONB,
    new_value_json  JSONB,
    ip_address      INET,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Coupons & Promo Codes
CREATE TABLE coupons (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                VARCHAR(30) UNIQUE NOT NULL,
    discount_type       VARCHAR(20) NOT NULL CHECK (discount_type IN ('percent', 'flat')),
    discount_value      NUMERIC(10, 2) NOT NULL,
    min_duration_months SMALLINT DEFAULT 1,
    max_uses            INTEGER,
    used_count          INTEGER DEFAULT 0,
    valid_from          TIMESTAMPTZ,
    valid_until         TIMESTAMPTZ,
    is_active           BOOLEAN DEFAULT TRUE,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Global Master Barcode Catalog (Shared across all shops)
CREATE TABLE global_products (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barcode         VARCHAR(64) UNIQUE NOT NULL,
    name            VARCHAR(200) NOT NULL,
    brand           VARCHAR(120),
    category        VARCHAR(100),
    unit            VARCHAR(20) DEFAULT 'pcs',
    mrp             NUMERIC(12, 2),
    image_url       TEXT,
    status          VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
    submitted_by    UUID REFERENCES shops(id),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 5. System Config & App Force Update Controls
CREATE TABLE system_settings (
    key             VARCHAR(80) PRIMARY KEY, -- 'app_version_android', 'maintenance_mode'
    value_json      JSONB NOT NULL,
    updated_by      UUID REFERENCES admin_users(id),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
