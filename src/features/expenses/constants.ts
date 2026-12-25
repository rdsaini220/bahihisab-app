import type { Ionicons } from '@expo/vector-icons';
import type { ExpenseCategory, ExpensePaymentMode, ExpenseRange } from './types';

export interface ExpenseCategoryMeta {
  key: ExpenseCategory;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  { key: 'tea_misc', label: 'Chai / Nashta', hint: 'e.g. Staff chai, biscuit', icon: 'cafe-outline' },
  { key: 'transport', label: 'Auto / Bhada', hint: 'e.g. Delivery, maal bhada', icon: 'car-outline' },
  { key: 'electricity', label: 'Bijli Bill', hint: 'e.g. Monthly bijli bill', icon: 'flash-outline' },
  { key: 'salary', label: 'Staff Salary', hint: 'e.g. Helper advance / salary', icon: 'people-outline' },
  { key: 'rent', label: 'Kiraya', hint: 'e.g. Dukaan rent', icon: 'home-outline' },
  { key: 'maintenance', label: 'Repair', hint: 'e.g. Fan, fridge, wiring', icon: 'build-outline' },
  { key: 'other', label: 'Other', hint: 'e.g. Packaging, safai', icon: 'receipt-outline' },
];

export const QUICK_EXPENSE_AMOUNTS = [20, 50, 100, 500, 1000] as const;
export const QUICK_OPENING_AMOUNTS = [0, 500, 1000, 2000] as const;

export const PAYMENT_MODES: Array<{
  key: ExpensePaymentMode;
  label: string;
  shortLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'upi', label: 'UPI / Bank', shortLabel: 'UPI / Bank', icon: 'phone-portrait-outline' },
  { key: 'cash', label: 'Cash (Galla)', shortLabel: 'Cash', icon: 'cash-outline' },
  { key: 'bank', label: 'Card', shortLabel: 'Card', icon: 'card-outline' },
];

export const EXPENSE_RANGE_LABELS: Array<{ key: ExpenseRange; label: string }> = [
  { key: 'today', label: 'Aaj' },
  { key: 'week', label: '7 Din' },
  { key: 'month', label: 'Is Mahine' },
  { key: 'all', label: 'Sab' },
];

export function formatExpenseMoney(val?: string | number | null): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${Math.abs(num).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function parseExpenseAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}
