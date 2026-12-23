import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidEmail, isValidPhoneNumber } from '@/utils/validation';
import { sanitizeInputText, shouldDisallowAllSpaces } from '@/utils/inputSanitizer';
import {
  isPhoneInContacts,
  maskPhoneNumber,
  matchNameScore,
} from '@/utils/contactHelper';
import { formatNumber } from '@/utils/formatNumber';
import { formatCurrency } from '@/utils/currency';
import { findBestCategoryMatch } from '@/features/category/utils/categoryMatcher';
import { Category } from '@/features/category/types';

test('isValidEmail and isValidPhoneNumber reject invalid inputs and accept valid mobile numbers', () => {
  assert.equal(isValidEmail('radhe@bahipen.com'), true);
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
  assert.equal(sanitizeInputText('  radhe @bahipen.com ', { keyboardType: 'email-address' }), 'radhe@bahipen.com');
  assert.equal(sanitizeInputText('   Goa Trip Dinner  ', { fieldName: 'title' }), 'Goa Trip Dinner  ');
});

test('contactHelper masks numbers, matches 10-digit suffix, and avoids partial first-name false positives', () => {
  assert.equal(maskPhoneNumber('+919772168220'), '+919XXXXX8220');
  assert.equal(maskPhoneNumber('9772168220'), 'XXXXXX8220');
  assert.equal(maskPhoneNumber('1234'), 'XXXX');

  assert.equal(
    isPhoneInContacts('+91 97721 68220', [
      { id: 'c1', name: 'Radhe', phone: '09772168220', normalizedPhone: '9772168220' },
    ]),
    true
  );
  assert.equal(
    isPhoneInContacts('+91 99999 00000', [
      { id: 'c1', name: 'Radhe', phone: '9772168220', normalizedPhone: '9772168220' },
    ]),
    false
  );

  assert.equal(matchNameScore('Pradeep Kumar', 'Pradeep Kumar'), 100);
  assert.equal(matchNameScore('Pradeep', 'Deep'), 0);
  assert.equal(matchNameScore('Pradeep Kumar', 'Pradeep Jangir'), 0);
  assert.equal(matchNameScore('Pradeep', 'Pradeep Jangir'), 95);
});

test('formatNumber and formatCurrency handle Indian locale, compact mode, signs, and nullish values', () => {
  assert.equal(formatNumber(null), '0');
  assert.equal(formatNumber(90000, { currency: '₹', compact: true }), '₹90K');
  assert.equal(formatNumber(14500, { currency: '₹', compact: true }), '₹14.5K');
  assert.equal(formatNumber(1330000, { currency: '₹', compact: true }), '₹1.33M');
  assert.equal(formatNumber(-250, { currency: '₹', sign: true }), '-₹250');
  assert.equal(formatCurrency(1000, 'INR'), '₹1,000');
});

test('findBestCategoryMatch respects strict transaction_type separation', () => {
  const categories: Category[] = [
    {
      id: 'c-groc',
      name: 'Groceries',
      icon: 'cart',
      transaction_type: 'EXPENSE',
      source: 'SYSTEM',
      is_active: true,
    },
    {
      id: 'c-sal',
      name: 'Salary',
      icon: 'cash',
      transaction_type: 'INCOME',
      source: 'SYSTEM',
      is_active: true,
    },
    {
      id: 'c-inv',
      name: 'Mutual Funds',
      icon: 'trending-up',
      transaction_type: 'INVESTMENT',
      source: 'SYSTEM',
      is_active: true,
    },
  ];

  assert.equal(findBestCategoryMatch('Paid to Blinkit', categories, 'EXPENSE')?.id, 'c-groc');
  assert.equal(findBestCategoryMatch('Monthly Salary Credit', categories, 'INCOME')?.id, 'c-sal');
  assert.equal(findBestCategoryMatch('SIP Mutual Fund', categories, 'INVESTMENT')?.id, 'c-inv');
  // Strict isolation: EXPENSE category must never match INCOME type
  assert.equal(findBestCategoryMatch('Blinkit', categories, 'INCOME'), null);
});
