import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidEmail, isValidPhoneNumber } from '@/utils/validation';
import { sanitizeInputText, shouldDisallowAllSpaces } from '@/utils/inputSanitizer';
import { formatNumber } from '@/utils/formatNumber';
import { formatCurrency } from '@/utils/currency';

test('isValidEmail and isValidPhoneNumber reject invalid inputs and accept valid mobile numbers', () => {
  assert.equal(isValidEmail('radhe@bahihisab.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);

  assert.equal(isValidPhoneNumber('9772168220'), true);
  assert.equal(isValidPhoneNumber('+919772168220'), true);
  assert.equal(isValidPhoneNumber('09772168220'), true);
  assert.equal(isValidPhoneNumber('198'), false);
  assert.equal(isValidPhoneNumber('*400#'), false);
  assert.equal(isValidPhoneNumber('1234567890'), false);
  assert.equal(isValidPhoneNumber(''), false);
});

test('sanitizeInputText strips all spaces for identifier/numeric fields and only leading spaces for text fields', () => {
  assert.equal(shouldDisallowAllSpaces({ fieldName: 'amount' }), true);
  assert.equal(shouldDisallowAllSpaces({ keyboardType: 'email-address' }), true);
  assert.equal(shouldDisallowAllSpaces({ fieldName: 'description' }), false);

  assert.equal(sanitizeInputText(' 12 50.50 ', { fieldName: 'amount' }), '1250.50');
  assert.equal(
    sanitizeInputText('  radhe @bahihisab.com ', { keyboardType: 'email-address' }),
    'radhe@bahihisab.com'
  );
  assert.equal(
    sanitizeInputText('   Aashirvaad Atta 5kg  ', { fieldName: 'title' }),
    'Aashirvaad Atta 5kg  '
  );
});

test('formatNumber and formatCurrency handle Indian locale, compact mode, signs, and nullish values', () => {
  assert.equal(formatNumber(null), '0');
  assert.equal(formatNumber(90000, { currency: '₹', compact: true }), '₹90K');
  assert.equal(formatNumber(14500, { currency: '₹', compact: true }), '₹14.5K');
  assert.equal(formatNumber(1330000, { currency: '₹', compact: true }), '₹1.33M');
  assert.equal(formatNumber(-250, { currency: '₹', sign: true }), '-₹250');
  assert.equal(formatCurrency(1000, 'INR'), '₹1,000');
});
