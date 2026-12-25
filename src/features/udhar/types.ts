export type PartyType = 'customer' | 'supplier' | 'both';
export type PaymentDirection = 'in' | 'out';
export type LedgerPaymentMode = 'upi' | 'cash' | 'bank' | 'cheque';

export interface PartyItem {
  id: string;
  shop_id: string;
  party_type: PartyType;
  name: string;
  phone?: string | null;
  gstin?: string | null;
  address?: string | null;
  credit_limit: string;
  total_receivable: string;
  total_payable: string;
  due_today: boolean;
  next_due_date?: string | null;
  version_number: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface PartySummaryKPIs {
  total_receivable: string;
  total_payable: string;
  due_today_count: number;
}

export interface PartyListResponse {
  items: PartyItem[];
  total: number;
  summary: PartySummaryKPIs;
}

export interface PartyLedgerEntry {
  entry_type: 'bill' | 'sales_return' | 'purchase' | 'purchase_return' | 'payment_in' | 'payment_out';
  entry_id: string;
  reference: string;
  date: string;
  debit: string;
  credit: string;
  running_balance: string;
  payment_mode?: string | null;
  due_date?: string | null;
  promised_date?: string | null;
  note?: string | null;
}

export interface PartyDetailResponse {
  party: PartyItem;
  timeline: PartyLedgerEntry[];
}

export interface PartyStatementResponse {
  party: PartyItem;
  generated_at: string;
  opening_balance: string;
  closing_receivable: string;
  closing_payable: string;
  entries: PartyLedgerEntry[];
}

export interface PartyCreatePayload {
  party_type: PartyType;
  name: string;
  phone?: string | null;
  gstin?: string | null;
  address?: string | null;
  credit_limit?: string;
}

export interface PaymentRecordCreatePayload {
  direction: PaymentDirection;
  invoice_id?: string | null;
  purchase_id?: string | null;
  amount: string;
  payment_mode: LedgerPaymentMode;
  reference_no?: string | null;
  note?: string | null;
  next_promise_date?: string | null;
  client_sync_id?: string | null;
}

export interface PaymentRecordResponse {
  id: string;
  party_id: string;
  direction: PaymentDirection;
  amount: string;
  payment_mode: LedgerPaymentMode;
  paid_at: string;
  note?: string | null;
}
