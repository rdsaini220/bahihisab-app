/**
 * Dynamic UPI Payment URI builder & validator.
 * Mirrors `bahihisab-monorepo/packages/common/src/core_common/upi.py`.
 */
import { paiseToFixed, toPaise, type NumericInput } from './money';

const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

export function isValidUpiId(upiId?: string | null): boolean {
  if (!upiId) return false;
  return UPI_REGEX.test(upiId.trim());
}

export interface BuildUpiUriInput {
  upiId: string;
  payeeName: string;
  amount?: NumericInput;
  note?: string;
  transactionRef?: string;
}

export function buildUpiUri(input: BuildUpiUriInput): string | null {
  const cleanId = input.upiId.trim();
  if (!isValidUpiId(cleanId)) return null;

  const params = new URLSearchParams();
  params.set('pa', cleanId);
  params.set('pn', input.payeeName.trim() || 'Shop');

  if (input.amount !== undefined && input.amount !== null) {
    const paise = toPaise(input.amount);
    if (paise > 0) {
      params.set('am', paiseToFixed(paise));
    }
  }

  params.set('cu', 'INR');
  if (input.note?.trim()) {
    params.set('tn', input.note.trim());
  }
  if (input.transactionRef?.trim()) {
    params.set('tr', input.transactionRef.trim());
  }

  return `upi://pay?${params.toString()}`;
}
