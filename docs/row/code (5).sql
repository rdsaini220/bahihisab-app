-- Fast camera barcode lookup (< 5ms)
CREATE INDEX idx_products_shop_barcode ON products(shop_id, barcode) WHERE deleted_at IS NULL;

-- Low Stock & Out-of-Stock alert lists
CREATE INDEX idx_products_low_stock ON products(shop_id, stock_qty) WHERE is_active = TRUE AND deleted_at IS NULL;

-- Expiring Soon dashboard list
CREATE INDEX idx_batches_expiry ON product_batches(shop_id, expiry_date) WHERE qty_available > 0;

-- Daily / Weekly Sales & Profit Reports
CREATE INDEX idx_invoices_shop_date ON invoices(shop_id, created_at DESC) WHERE deleted_at IS NULL;

-- Offline mobile delta sync (pull changes since last_sync_time)
CREATE INDEX idx_products_updated ON products(shop_id, updated_at);
CREATE INDEX idx_invoices_updated ON invoices(shop_id, updated_at);

-- Pending BahiPen webhook worker
CREATE INDEX idx_outbox_pending ON integration_outbox(sync_status, created_at) WHERE sync_status = 'pending';
