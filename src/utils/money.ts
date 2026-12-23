/**
 * Exact integer-paise money & quantity math for BahiHisab Mobile POS.
 * Mirrors `bahihisab-monorepo/packages/common/src/core_common/money.py`.
 * Zero floating-point drift on line items, discounts, GST, or waste loss.
 */

export type NumericInput = number | string | null | undefined;

const PAISE_SCALE = 100;
const QTY_SCALE = 1000;

function roundHalfUp(value: number): number {
  return value >= 0 ? Math.floor(value + 0.5 + Number.EPSILON) : Math.ceil(value - 0.5 - Number.EPSILON);
}

/** Parse numeric input safely into exact integer paise (1 INR = 100 paise). */
export function toPaise(value: NumericInput): number {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'string' ? Number(value.trim()) : value;
  if (!Number.isFinite(parsed)) return 0;
  return roundHalfUp(parsed * PAISE_SCALE);
}

/** Convert integer paise back to fixed 2-decimal string (e.g. "105.50"). */
export function paiseToFixed(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.trunc(paise) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / PAISE_SCALE);
  const rem = abs % PAISE_SCALE;
  return `${sign}${rupees}.${String(rem).padStart(2, '0')}`;
}

/** Convert integer paise to number for display/charts only (never accumulate floats). */
export function paiseToNumber(paise: number): number {
  return Number(paiseToFixed(paise));
}

/** Parse quantity safely into integer milli-units (1.000 kg = 1000). */
export function toMilliQty(value: NumericInput): number {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'string' ? Number(value.trim()) : value;
  if (!Number.isFinite(parsed)) return 0;
  return roundHalfUp(parsed * QTY_SCALE);
}

/** Format milli-qty to trimmed string (e.g. 1500 -> "1.5", 2000 -> "2", 750 -> "0.75"). */
export function formatQty(value: NumericInput): string {
  const milli = toMilliQty(value);
  return (milli / QTY_SCALE).toFixed(3).replace(/\.?0+$/, '') || '0';
}

/** Format INR currency cleanly with Indian grouping (e.g. "₹1,25,000.00"). */
export function formatINR(value: NumericInput, decimals = 2): string {
  const num = paiseToNumber(toPaise(value));
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export interface LineCalcInput {
  qty: NumericInput;
  unitPrice: NumericInput;
  discountAmount?: NumericInput;
  taxRate?: NumericInput;
  inclusiveTax?: boolean;
}

export interface LineCalcResult {
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  subtotal: string;
  taxAmount: string;
  lineTotal: string;
}

/** Calculate exact line subtotal, GST tax, and line total in paise. */
export function calculateLineTotals(input: LineCalcInput): LineCalcResult {
  const milliQty = toMilliQty(input.qty);
  const unitPaise = toPaise(input.unitPrice);
  const discountPaise = Math.max(0, toPaise(input.discountAmount));
  const rateBps = toPaise(input.taxRate); // e.g. 5.00% -> 500 bps

  const grossPaise = roundHalfUp((milliQty * unitPaise) / QTY_SCALE);
  const netBeforeTaxRule = Math.max(0, grossPaise - discountPaise);

  let subtotalPaise: number;
  let taxPaise: number;
  let totalPaise: number;

  if (rateBps <= 0) {
    subtotalPaise = netBeforeTaxRule;
    taxPaise = 0;
    totalPaise = netBeforeTaxRule;
  } else if (input.inclusiveTax) {
    const divisor = 10000 + rateBps;
    subtotalPaise = roundHalfUp((netBeforeTaxRule * 10000) / divisor);
    taxPaise = netBeforeTaxRule - subtotalPaise;
    totalPaise = netBeforeTaxRule;
  } else {
    subtotalPaise = netBeforeTaxRule;
    taxPaise = roundHalfUp((subtotalPaise * rateBps) / 10000);
    totalPaise = subtotalPaise + taxPaise;
  }

  return {
    subtotalPaise,
    taxPaise,
    totalPaise,
    subtotal: paiseToFixed(subtotalPaise),
    taxAmount: paiseToFixed(taxPaise),
    lineTotal: paiseToFixed(totalPaise),
  };
}

export interface InvoiceSummaryResult {
  subtotal: string;
  itemDiscountTotal: string;
  billDiscountAmount: string;
  taxAmount: string;
  roundOffAmount: string;
  totalAmount: string;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
}

/** Calculate exact invoice summary matching backend `calculate_invoice_summary`. */
export function calculateInvoiceSummary(
  lines: LineCalcInput[],
  options?: { billDiscountAmount?: NumericInput; roundToRupee?: boolean }
): InvoiceSummaryResult {
  let subtotalPaise = 0;
  let itemDiscountPaise = 0;
  let taxPaise = 0;
  let preBillTotalPaise = 0;

  for (const line of lines) {
    const calc = calculateLineTotals(line);
    subtotalPaise += calc.subtotalPaise;
    itemDiscountPaise += Math.max(0, toPaise(line.discountAmount));
    taxPaise += calc.taxPaise;
    preBillTotalPaise += calc.totalPaise;
  }

  const billDiscountPaise = Math.max(0, toPaise(options?.billDiscountAmount));
  const afterDiscountPaise = Math.max(0, preBillTotalPaise - billDiscountPaise);

  let finalPaise = afterDiscountPaise;
  let roundOffPaise = 0;
  if (options?.roundToRupee) {
    finalPaise = roundHalfUp(afterDiscountPaise / PAISE_SCALE) * PAISE_SCALE;
    roundOffPaise = finalPaise - afterDiscountPaise;
  }

  return {
    subtotal: paiseToFixed(subtotalPaise),
    itemDiscountTotal: paiseToFixed(itemDiscountPaise),
    billDiscountAmount: paiseToFixed(billDiscountPaise),
    taxAmount: paiseToFixed(taxPaise),
    roundOffAmount: paiseToFixed(roundOffPaise),
    totalAmount: paiseToFixed(finalPaise),
    subtotalPaise,
    taxPaise,
    totalPaise: finalPaise,
  };
}

/** Estimate damaged/waste stock loss (`qty * purchasePrice`). */
export function calculateWasteLoss(qty: NumericInput, purchasePrice: NumericInput): string {
  const milliQty = Math.max(0, toMilliQty(qty));
  const costPaise = Math.max(0, toPaise(purchasePrice));
  return paiseToFixed(roundHalfUp((milliQty * costPaise) / QTY_SCALE));
}
