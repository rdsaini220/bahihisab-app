/**
 * Strict domain types aligned 1:1 with `bahihisab-monorepo/apps/api-app` schemas.
 */

export type BusinessType = 'kirana' | 'garments' | 'autoparts' | 'mechanic' | 'general';

export type ItemType = 'product' | 'service';

export type VehicleType = 'bike' | 'auto' | 'car' | 'bus' | 'truck' | 'tractor' | 'other';

export interface VehicleInfo {
  vehicle_type?: VehicleType | null;
  vehicle_number?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  odometer_km?: string | null;
  note?: string | null;
}

export interface VehicleSuggestion {
  vehicle_number: string;
  vehicle_type?: VehicleType | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  last_odometer_km?: string | null;
  last_bill_date?: string | null;
}

export type ShopRole = 'owner' | 'manager' | 'cashier' | 'stock_manager' | 'accountant';

export type PaymentMode = 'upi' | 'cash' | 'udhar' | 'mixed';

export type PaymentStatus = 'paid' | 'pending' | 'partial' | 'void';

export type WasteReason = 'expired' | 'damaged' | 'leaked' | 'theft' | 'other';

export type OcrStatus = 'manual' | 'processing' | 'extracted' | 'confirmed' | 'failed';

export type InvoiceTemplateType = 'bahikhata' | '58mm' | '80mm' | 'a4' | 'minimal';

export interface ShopPermissions {
  can_create_bill?: boolean;
  can_delete_bill?: boolean;
  can_edit_price?: boolean;
  can_give_discount?: boolean;
  can_view_stock?: boolean;
  can_manage_stock?: boolean;
  can_edit_stock?: boolean;
  can_scan_purchase?: boolean;
  can_log_waste?: boolean;
  can_view_reports?: boolean;
  can_view_profit?: boolean;
  can_manage_team?: boolean;
  can_manage_settings?: boolean;
}

export interface InvoiceConfig {
  template?: InvoiceTemplateType;
  show_logo?: boolean;
  show_gstin?: boolean;
  show_customer_phone?: boolean;
  show_auspicious_header?: boolean;
  auspicious_text?: string;
  show_smart_qr?: boolean;
  show_upi_qr?: boolean;
  accent_color?: string;
  footer_note?: string;
  footer_message?: string;
}

export interface ShopQuotaSummary {
  effective_plan_code: string;
  shops_owned_count: number;
  max_shops_limit: number | null;
  can_create_shop: boolean;
}

export interface ShopSummaryItem {
  id: string;
  shop_id: string;
  name: string;
  business_type: BusinessType;
  role: ShopRole;
  owner_id: string;
  is_owner: boolean;
  logo_url?: string | null;
  is_business_type_locked: boolean;
  total_data_records: number;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  upi_id?: string | null;
}

export interface ShopListResponse {
  shops: ShopSummaryItem[];
  quota: ShopQuotaSummary;
}

export interface ShopDeleteResponse {
  deleted_shop_id: string;
  message: string;
  remaining_shops: ShopSummaryItem[];
  active_shop_id: string | null;
  active_shop_role: ShopRole | null;
  needs_shop_setup: boolean;
  accessToken: string;
  refreshToken: string;
  quota: ShopQuotaSummary;
}

export interface LocalImageAsset {
  uri: string;
  fileName?: string;
  mimeType?: string;
}

export interface Shop {
  id: string;
  owner_id: string;
  name: string;
  business_type: BusinessType;
  gstin?: string | null;
  upi_id?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  logo_url?: string | null;
  invoice_prefix: string;
  next_invoice_seq: number;
  invoice_config_json: InvoiceConfig;
  modules_config_json: Record<string, boolean>;
  is_business_type_locked?: boolean;
  data_counts?: Record<string, number>;
  version_number: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ShopMember {
  id: string;
  shop_id: string;
  user_id: string;
  user_name: string;
  user_phone: string;
  role: ShopRole;
  status: string;
  permissions_json: Partial<ShopPermissions>;
  effective_permissions: ShopPermissions;
  is_new_account?: boolean;
  created_at?: string | null;
}

export interface BusinessTypeTemplate {
  key: BusinessType;
  label: string;
  description: string;
  enabled_modules: Record<string, boolean>;
  default_units: string[];
  custom_fields: Array<Record<string, unknown>>;
}

export interface Product {
  id: string;
  shop_id: string;
  item_type?: ItemType;
  barcode?: string | null;
  sku?: string | null;
  name: string;
  category?: string | null;
  unit: string;
  is_loose_item: boolean;
  purchase_price: string;
  selling_price: string;
  wholesale_price?: string | null;
  mrp?: string | null;
  tax_rate: string;
  stock_qty: string;
  low_stock_threshold: string;
  image_url?: string | null;
  metadata_json: Record<string, unknown>;
  is_active: boolean;
  is_deleted?: boolean;
  version_number: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ProductBatch {
  id: string;
  shop_id: string;
  product_id: string;
  batch_number?: string | null;
  expiry_date?: string | null;
  purchase_price?: string | null;
  mrp?: string | null;
  qty_available: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  product_id?: string | null;
  batch_id?: string | null;
  name_snapshot: string;
  unit_snapshot: string;
  qty: string;
  unit_price: string;
  discount_amount: string;
  tax_rate: string;
  tax_amount: string;
  line_total: string;
}

export interface InvoiceQRInfo {
  qr_mode: 'inline_json' | 'hybrid_url' | string;
  short_token: string;
  schema_version: string;
  qr_content: string;
  preview_url: string;
  scan_count: number;
}

export interface Invoice {
  id: string;
  shop_id: string;
  invoice_number: string;
  client_sync_id?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  total_amount: string;
  payment_mode: PaymentMode;
  payment_status: PaymentStatus;
  doc_type?: 'bill' | 'estimate' | 'sales_return';
  price_tier?: 'retail' | 'wholesale';
  party_id?: string | null;
  paid_amount?: string;
  due_amount?: string;
  due_date?: string | null;
  promised_date?: string | null;
  valid_until?: string | null;
  vehicle_number?: string | null;
  vehicle_info?: VehicleInfo | null;
  mixed_cash_amount?: string;
  mixed_upi_amount?: string;
  round_off_amount?: string;
  shop_snapshot?: Partial<Shop> | null;
  invoice_config_snapshot?: InvoiceConfig | null;
  upi_uri?: string | null;
  qr?: InvoiceQRInfo | null;
  items: InvoiceItem[];
  version_number: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CartItem {
  key: string;
  productId: string | null;
  batchId?: string | null;
  name: string;
  barcode?: string | null;
  unit: string;
  qty: number;
  unitPrice: string;
  retailPrice?: string;
  wholesalePrice?: string | null;
  taxRate: string;
  discountAmount: string;
  inclusiveTax: boolean;
}

export interface WasteLog {
  id: string;
  shop_id: string;
  product_id: string;
  batch_id?: string | null;
  qty: string;
  reason: WasteReason;
  loss_amount: string;
  photo_url?: string | null;
  note?: string | null;
  created_at?: string | null;
}

export interface PurchaseItem {
  id: string;
  product_id?: string | null;
  name_extracted: string;
  qty: string;
  purchase_price: string;
  mrp?: string | null;
  batch_number?: string | null;
  expiry_date?: string | null;
  line_total: string;
}

export interface Purchase {
  id: string;
  shop_id: string;
  supplier_name?: string | null;
  supplier_phone?: string | null;
  supplier_gstin?: string | null;
  invoice_no?: string | null;
  invoice_date?: string | null;
  total_amount: string;
  bill_image_url?: string | null;
  ocr_status: OcrStatus;
  ocr_provider?: string | null;
  ocr_confidence_score?: string | null;
  doc_type?: 'purchase' | 'purchase_return';
  party_id?: string | null;
  paid_amount?: string;
  due_amount?: string;
  payment_mode?: 'upi' | 'cash' | 'bank' | 'cheque' | string;
  payment_status?: 'paid' | 'partial' | 'pending';
  due_date?: string | null;
  planned_pay_date?: string | null;
  shop_snapshot?: Partial<Shop> | null;
  invoice_config_snapshot?: InvoiceConfig | null;
  items: PurchaseItem[];
  created_at?: string | null;
}

export interface SalesSummary {
  range_start: string;
  range_end: string;
  bill_count: number;
  gross_sales: string;
  total_discount: string;
  total_tax: string;
  net_sales: string;
  udhar_pending: string;
  gross_profit?: string | null;
  waste_loss: string;
  // V2 P&L Waterfall & due KPIs
  cogs?: string | null;
  total_expenses?: string;
  net_profit_or_loss?: string | null;
  udhar_due_today?: string;
  supplier_due_total?: string;
  payment_mode_split: Record<string, string>;
  daily_sales?: Array<{
    date: string;
    label: string;
    total: string;
    bill_count: number;
  }>;
}

export interface GstSlabItem {
  tax_rate: string;
  taxable_value: string;
  cgst_amount: string;
  sgst_amount: string;
  total_tax: string;
}

export interface GstSummary {
  range_start: string;
  range_end: string;
  total_taxable: string;
  total_tax: string;
  slabs: GstSlabItem[];
}

export interface SyncPushItemResult {
  entity_type: 'product' | 'invoice' | 'stock_adjustment';
  client_id: string;
  status: 'synced' | 'duplicate_ignored' | 'conflict' | 'error';
  server_id?: string | null;
  server_version?: number | null;
  server_snapshot?: Record<string, unknown> | null;
  error?: string | null;
}

export interface SyncPushResponse {
  server_time: string;
  synced_count: number;
  duplicate_count: number;
  conflict_count: number;
  error_count: number;
  results: SyncPushItemResult[];
}
