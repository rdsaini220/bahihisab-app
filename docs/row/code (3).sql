-- 10. Supplier Purchase Bills (OCR Image -> Structured JSON)
CREATE TABLE purchases (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    supplier_name       VARCHAR(160),
    supplier_phone      VARCHAR(15),
    supplier_gstin      VARCHAR(20),
    invoice_no          VARCHAR(60),
    invoice_date        DATE,
    total_amount        NUMERIC(12, 2) NOT NULL,
    bill_image_url      TEXT,
    ocr_status          VARCHAR(20) DEFAULT 'manual' CHECK (ocr_status IN ('manual', 'processing', 'extracted', 'confirmed')),
    ocr_raw_json        JSONB,
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Purchase Line Items
CREATE TABLE purchase_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_id         UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
    product_id          UUID REFERENCES products(id),
    name_extracted      VARCHAR(200) NOT NULL,
    qty                 NUMERIC(12, 3) NOT NULL,
    purchase_price      NUMERIC(12, 2) NOT NULL,
    mrp                 NUMERIC(12, 2),
    batch_number        VARCHAR(60),
    expiry_date         DATE,
    line_total          NUMERIC(12, 2) NOT NULL
);

-- 12. Waste / Damaged / Expired Stock Entries
CREATE TABLE waste_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    product_id          UUID NOT NULL REFERENCES products(id),
    batch_id            UUID REFERENCES product_batches(id),
    qty                 NUMERIC(12, 3) NOT NULL,
    reason              VARCHAR(30) NOT NULL CHECK (reason IN ('expired', 'damaged', 'leaked', 'other')),
    loss_amount         NUMERIC(12, 2) NOT NULL,
    photo_url           TEXT,
    note                TEXT,
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);
