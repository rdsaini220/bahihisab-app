CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Universal Users (mobile_number links to BahiPen later)
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile_number   VARCHAR(15) UNIQUE NOT NULL,
    name            VARCHAR(120),
    email           VARCHAR(160),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Shops / Businesses
CREATE TABLE shops (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id            UUID NOT NULL REFERENCES users(id),
    name                VARCHAR(160) NOT NULL,
    business_type       VARCHAR(40) NOT NULL CHECK (
                            business_type IN ('kirana', 'medical', 'garments', 'hardware', 'general')
                        ),
    gstin               VARCHAR(20),
    upi_id              VARCHAR(100),
    phone               VARCHAR(15),
    address             TEXT,
    invoice_prefix      VARCHAR(12) DEFAULT 'INV',
    next_invoice_seq    INTEGER DEFAULT 1,
    -- Stores template style, accent color, logo URL, toggles (JSON QR, UPI QR, GST, footer note)
    invoice_config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    -- Stores enabled modules based on business_type
    modules_config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

-- 3. Multi-Role Team Members
CREATE TABLE shop_members (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role                VARCHAR(30) NOT NULL CHECK (
                            role IN ('owner', 'manager', 'cashier', 'stock_manager', 'accountant')
                        ),
    -- Granular overrides: {"can_edit_price": false, "can_delete_bill": false, "can_view_profit": false}
    permissions_json    JSONB NOT NULL DEFAULT '{}'::jsonb,
    status              VARCHAR(20) DEFAULT 'active' CHECK (status IN ('invited', 'active', 'disabled')),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (shop_id, user_id)
);
