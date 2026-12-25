export type ExpenseCategory =
  | 'rent'
  | 'electricity'
  | 'salary'
  | 'transport'
  | 'maintenance'
  | 'tea_misc'
  | 'other';

export type ExpensePaymentMode = 'cash' | 'upi' | 'bank';
export type ExpenseRange = 'today' | 'week' | 'month' | 'all';

export interface ShopExpenseItem {
  id: string;
  shop_id: string;
  category: ExpenseCategory;
  title: string;
  amount: string;
  payment_mode: ExpensePaymentMode;
  expense_date: string;
  bill_photo_url?: string | null;
  note?: string | null;
  created_at?: string | null;
}

export interface ExpenseListResponse {
  items: ShopExpenseItem[];
  total: number;
  total_amount: string;
  category_totals: Record<string, string>;
}

export interface ExpenseCreatePayload {
  category: ExpenseCategory;
  title: string;
  amount: string;
  payment_mode: ExpensePaymentMode;
  expense_date?: string | null;
  note?: string | null;
}

export interface GallaStatusResponse {
  id?: string | null;
  shop_id: string;
  log_date: string;
  opening_cash: string;
  cash_sales: string;
  udhar_collected_cash: string;
  cash_expenses: string;
  expected_closing_cash: string;
  actual_cash?: string | null;
  difference?: string | null;
  note?: string | null;
  is_closed: boolean;
  closed_at?: string | null;
}

export interface GallaOpenPayload {
  opening_cash: string;
  note?: string | null;
}

export interface GallaClosePayload {
  actual_cash: string;
  opening_cash?: string | null;
  note?: string | null;
}
