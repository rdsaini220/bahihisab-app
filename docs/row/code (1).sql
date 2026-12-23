-- 4. Master Products
CREATE TABLE products (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    barcode             VARCHAR(64),
    sku                 VARCHAR(64),
    name                VARCHAR(200) NOT NULL,
    category            VARCHAR(100),
    unit                VARCHAR(20) NOT NULL DEFAULT 'pcs', -- pcs, kg, g, ltr, box, meter
    is_loose_item       BOOLEAN DEFAULT FALSE,
    purchase_price      NUMERIC(12, 2) NOT NULL DEFAULT 0,
    selling_price       NUMERIC(12, 2) NOT NULL,
    mrp                 NUMERIC(12, 2),
    tax_rate            NUMERIC(5, 2) DEFAULT 0,            -- GST % (0, 5, 12, 18, 28)
    stock_qty           NUMERIC(12, 3) NOT NULL DEFAULT 0,  -- Cached total stock
    low_stock_threshold NUMERIC(12, 3) DEFAULT 5,
    image_url           TEXT,
    -- Dynamic fields: medical={"salt":"..."}, garments={"size":"L","color":"Green"}
    metadata_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active           BOOLEAN DEFAULT TRUE,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

-- 5. Product Batches (Crucial for Kirana & Medical Expiry Tracking)
CREATE TABLE product_batches (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    batch_number        VARCHAR(60),
    expiry_date         DATE,
    purchase_price      NUMERIC(12, 2),
    mrp                 NUMERIC(12, 2),
    qty_available       NUMERIC(12, 3) NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Immutable Stock Movement Ledger (Audit Trail for every stock +/-)
CREATE TABLE stock_movements (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    product_id          UUID NOT NULL REFERENCES products(id),
    batch_id            UUID REFERENCES product_batches(id),
    movement_type       VARCHAR(30) NOT NULL CHECK (
                            movement_type IN ('sale', 'purchase', 'waste', 'adjustment', 'return')
                        ),
    qty_change          NUMERIC(12, 3) NOT NULL, -- negative for sale/waste, positive for purchase
    reference_id        UUID,                    -- invoice_id / purchase_id / waste_log_id
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);
