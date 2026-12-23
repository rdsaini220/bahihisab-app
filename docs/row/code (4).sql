-- 13. Event Outbox for Phase 2 BahiPen & ERP (Tally/Marg) Sync
CREATE TABLE integration_outbox (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id             UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    target_system       VARCHAR(30) NOT NULL DEFAULT 'bahipen', -- 'bahipen', 'tally', 'marg'
    event_type          VARCHAR(40) NOT NULL,                   -- 'invoice.created', 'purchase.confirmed', 'waste.logged'
    payload_json        JSONB NOT NULL,
    sync_status         VARCHAR(20) DEFAULT 'pending' CHECK (sync_status IN ('pending', 'sent', 'failed')),
    retry_count         INTEGER DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    processed_at        TIMESTAMPTZ
);
