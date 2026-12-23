-- 1. Master Plans (Free, Starter, Pro, Enterprise)
CREATE TABLE plans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(30) UNIQUE NOT NULL, -- 'free', 'starter', 'pro', 'enterprise'
    name            VARCHAR(80) NOT NULL,
    description     TEXT,
    sort_order      SMALLINT DEFAULT 0,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Plan Prices per Duration (0=Free, 1, 3, 6, 9, 12 months)
CREATE TABLE plan_prices (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id             UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    duration_months     SMALLINT NOT NULL CHECK (duration_months IN (0, 1, 3, 6, 9, 12)),
    currency            CHAR(3) DEFAULT 'INR',
    base_price          NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- Total price before discount
    discount_percent    NUMERIC(5, 2) DEFAULT 0,
    final_price         NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- Actual payable (excl. GST)
    effective_monthly   NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- Display ke liye: final_price / duration_months
    gst_percent         NUMERIC(5, 2) DEFAULT 18.00,
    is_active           BOOLEAN DEFAULT TRUE,
    UNIQUE (plan_id, duration_months)
);

-- 3. Master Features List (Kya-kya lock/unlock ho sakta hai)
CREATE TABLE features (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(60) UNIQUE NOT NULL,
    -- Example codes:
    -- 'monthly_bills_limit', 'max_team_members', 'ocr_purchase_scan',
    -- 'smart_json_qr', 'custom_invoice_designer', 'excel_bulk_import', 'expiry_alerts'
    name            VARCHAR(120) NOT NULL,
    value_type      VARCHAR(20) NOT NULL CHECK (value_type IN ('boolean', 'limit'))
);

-- 4. Plan -> Feature Mapping (Kis plan me kaunse feature & kitni limit)
CREATE TABLE plan_features (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id         UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    feature_id      UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    is_enabled      BOOLEAN DEFAULT FALSE,
    limit_value     INTEGER, -- NULL = unlimited, e.g. 150 bills/month or 5 team members
    UNIQUE (plan_id, feature_id)
);

-- 5. Active & Historical Shop Subscriptions (Kab se kab tak plan valid hai)
CREATE TABLE shop_subscriptions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    plan_id             UUID NOT NULL REFERENCES plans(id),
    plan_price_id       UUID REFERENCES plan_prices(id),
    duration_months     SMALLINT NOT NULL,       -- 0, 1, 3, 6, 9, 12
    starts_at           TIMESTAMPTZ NOT NULL,    -- Plan start date & time
    ends_at             TIMESTAMPTZ,             -- NULL for lifetime Free plan
    status              VARCHAR(20) NOT NULL CHECK (
                            status IN ('active', 'expired', 'cancelled', 'queued', 'grace_period')
                        ),
    auto_renew          BOOLEAN DEFAULT FALSE,
    -- Snapshot of price paid (agar baad me plan price badle to purana record safe rahe)
    amount_paid         NUMERIC(12, 2) NOT NULL DEFAULT 0,
    gst_amount          NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Subscription Payment Transactions (Razorpay / Cashfree / UPI)
CREATE TABLE subscription_payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id     UUID NOT NULL REFERENCES shop_subscriptions(id) ON DELETE CASCADE,
    shop_id             UUID NOT NULL REFERENCES shops(id),
    gateway             VARCHAR(30) DEFAULT 'razorpay', -- 'razorpay', 'cashfree', 'manual'
    gateway_order_id    VARCHAR(100),
    gateway_payment_id  VARCHAR(100),
    amount              NUMERIC(12, 2) NOT NULL,
    gst_amount          NUMERIC(12, 2) DEFAULT 0,
    total_paid          NUMERIC(12, 2) NOT NULL,
    status              VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'success', 'failed', 'refunded')),
    paid_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Monthly Usage Tracker (Limits enforce karne ke liye)
CREATE TABLE shop_usage_counters (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id         UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    feature_code    VARCHAR(60) NOT NULL, -- 'monthly_bills_limit', 'ocr_purchase_scan'
    period_month    CHAR(7) NOT NULL,     -- e.g. '2026-12'
    used_count      INTEGER NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (shop_id, feature_code, period_month)
);
