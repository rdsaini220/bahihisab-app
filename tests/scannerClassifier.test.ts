import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyScannedCode } from '@/utils/scannerClassifier';

test('classifyScannedCode identifies BahiHisab Smart Invoice URL QR', () => {
  const res = classifyScannedCode('https://bahihisab.com/i/AbCd1234Ef');
  assert.equal(res.kind, 'smart_invoice_qr');
  if (res.kind === 'smart_invoice_qr') {
    assert.equal(res.shortToken, 'AbCd1234Ef');
    assert.equal(res.inlineJson, null);
  }
});

test('classifyScannedCode identifies offline BH1 inline Smart Invoice JSON', () => {
  const raw = 'BH1:{"schema_version":"1.0","invoice_number":"INV-101","items":[{"name":"Oil","qty":"2"}]}';
  const res = classifyScannedCode(raw);
  assert.equal(res.kind, 'smart_invoice_qr');
  if (res.kind === 'smart_invoice_qr') {
    assert.equal(res.shortToken, null);
    assert.equal(res.inlineJson?.invoice_number, 'INV-101');
  }
});

test('classifyScannedCode separates UPI payment QR from product barcodes', () => {
  const res = classifyScannedCode('upi://pay?pa=shop@okaxis&pn=Sharma&am=183.00&cu=INR');
  assert.equal(res.kind, 'upi_qr');
});

test('classifyScannedCode treats EAN-13 and Code128 as product barcodes', () => {
  const ean = classifyScannedCode('  8901234567890  ');
  assert.equal(ean.kind, 'product_barcode');
  if (ean.kind === 'product_barcode') {
    assert.equal(ean.barcode, '8901234567890');
  }

  const c128 = classifyScannedCode('MED-BATCH-991');
  assert.equal(c128.kind, 'product_barcode');
});

test('classifyScannedCode marks empty input as unknown', () => {
  assert.equal(classifyScannedCode('   ').kind, 'unknown');
});
