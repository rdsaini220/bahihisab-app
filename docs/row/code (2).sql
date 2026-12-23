-- 7. Invoices (Sales Bills)
CREATE TABLE invoices (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    invoice_number      VARCHAR(40) NOT NULL,
    client_sync_id      UUID,                    -- Prevents duplicates during offline sync
    customer_name       VARCHAR(120),
    customer_phone      VARCHAR(15),
    subtotal            NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount_amount     NUMERIC(12, 2) NOT NULL DEFAULT 0,
    tax_amount          NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount        NUMERIC(12, 2) NOT NULL,
    payment_mode        VARCHAR(20) NOT NULL CHECK (payment_mode IN ('upi', 'cash', 'udhar', 'mixed')),
    payment_status      VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'partial', 'void')),
    created_by          UUID NOT NULL REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    UNIQUE (shop_id, invoice_number),
    UNIQUE (shop_id, client_sync_id)
);

-- 8. Invoice Line Items (Immutable Snapshots)
CREATE TABLE invoice_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id          UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id          UUID REFERENCES products(id), -- NULL allowed for one-off Quick Add items
    batch_id            UUID REFERENCES product_batches(id),
    name_snapshot       VARCHAR(200) NOT NULL,
    unit_snapshot       VARCHAR(20) DEFAULT 'pcs',
    qty                 NUMERIC(12, 3) NOT NULL,
    unit_price          NUMERIC(12, 2) NOT NULL,
    purchase_price_snap NUMERIC(12, 2) DEFAULT 0,     -- Helps compute accurate profit reports
    discount_amount     NUMERIC(12, 2) DEFAULT 0,
    tax_rate            NUMERIC(5, 2) DEFAULT 0,
    tax_amount          NUMERIC(12, 2) DEFAULT 0,
    line_total          NUMERIC(12, 2) NOT NULL
);

-- 9. Smart JSON Invoice QR Storage (Hybrid & Encrypted Model)
CREATE TABLE invoice_qr_tokens (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id          UUID UNIQUE NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    qr_mode             VARCHAR(20) NOT NULL CHECK (qr_mode IN ('inline_json', 'hybrid_url')),
    short_token         VARCHAR(32) UNIQUE NOT NULL,  -- Used in deep link / QR URL
    encrypted_payload   TEXT NOT NULL,                -- AES-256 encrypted full JSON invoice data
    schema_version      VARCHAR(10) DEFAULT '1.0',
    scan_count          INTEGER DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);
