import assert from 'node:assert/strict';
import test from 'node:test';

import { BRAND_CONFIG } from '../src/core/config/brand';
import { isValidBarcode, normalizeBarcode } from '../src/utils/barcode';
import {
  calculateInvoiceSummary,
  calculateLineTotals,
  calculateWasteLoss,
  formatINR,
  formatQty,
  paiseToFixed,
  toPaise,
} from '../src/utils/money';
import { buildUpiUri, isValidUpiId } from '../src/utils/upi';

test('money math handles exact paise without floating-point drift', () => {
  assert.equal(toPaise('0.10') + toPaise('0.20'), 30);
  assert.equal(paiseToFixed(30), '0.30');
  assert.equal(formatQty('1.500'), '1.5');
  assert.equal(formatQty('2.000'), '2');
  assert.equal(formatQty('0.001'), '0.001');
  assert.match(formatINR('125000.5'), /1,25,000\.50/);
});

test('calculateLineTotals handles exclusive and inclusive GST accurately', () => {
  const excl = calculateLineTotals({
    qty: '2.000',
    unitPrice: '50.00',
    taxRate: '5.00',
    inclusiveTax: false,
  });
  assert.equal(excl.subtotal, '100.00');
  assert.equal(excl.taxAmount, '5.00');
  assert.equal(excl.lineTotal, '105.00');

  const incl = calculateLineTotals({
    qty: '1',
    unitPrice: '105.00',
    taxRate: '5.00',
    inclusiveTax: true,
  });
  assert.equal(incl.subtotal, '100.00');
  assert.equal(incl.taxAmount, '5.00');
  assert.equal(incl.lineTotal, '105.00');
});

test('calculateInvoiceSummary applies bill discount and rupee rounding', () => {
  const summary = calculateInvoiceSummary(
    [
      { qty: 1, unitPrice: '100.00', taxRate: '18.00' },
      { qty: '0.750', unitPrice: '120.00', taxRate: '0.00' },
    ],
    { billDiscountAmount: '7.60', roundToRupee: true }
  );
  assert.equal(summary.subtotal, '190.00');
  assert.equal(summary.taxAmount, '18.00');
  assert.equal(summary.totalAmount, '200.00');
  assert.equal(summary.roundOffAmount, '-0.40');
});

test('calculateWasteLoss multiplies exact qty by unit cost', () => {
  assert.equal(calculateWasteLoss('1.500', '85.00'), '127.50');
  assert.equal(calculateWasteLoss('0', '100.00'), '0.00');
});

test('UPI validation and dynamic URI builder produce valid links', () => {
  assert.equal(isValidUpiId('sharma.kirana@okaxis'), true);
  assert.equal(isValidUpiId('invalid-upi'), false);
  const uri = buildUpiUri({
    upiId: 'sharma.kirana@okaxis',
    payeeName: 'Sharma Kirana',
    amount: '105.50',
    note: 'Invoice BH-00001',
    transactionRef: 'BH-00001',
  });
  assert.ok(uri && uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=sharma.kirana%40okaxis'));
  assert.ok(uri.includes('am=105.50'));
  assert.ok(uri.includes('cu=INR'));
});

test('barcode normalization strips whitespace and validates length', () => {
  assert.equal(normalizeBarcode(' 890 123 456 '), '890123456');
  assert.equal(isValidBarcode('8901234567890'), true);
  assert.equal(isValidBarcode('12'), false);
});

test('BRAND_CONFIG is locked to BahiHisab v1.0.0', () => {
  assert.equal(BRAND_CONFIG.name, 'BahiHisab');
  assert.equal(BRAND_CONFIG.slug, 'bahihisab');
  assert.equal(BRAND_CONFIG.scheme, 'bahihisab');
  assert.equal(BRAND_CONFIG.baseBundleId, 'com.bahihisab.app');
  assert.equal(BRAND_CONFIG.version, '1.0.0');
  assert.equal(BRAND_CONFIG.domain, 'bahihisab.com');
});
