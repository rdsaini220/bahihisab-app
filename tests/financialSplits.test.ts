import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFinancialSplits, getCurrencyPrecision } from '@/features/add-transaction/utils/financialSplits';
import { amountInputSchema, transactionSchema } from '@/features/add-transaction/schemas/addTransactionSchema';

const P_YOU = { id: 'u-1', user_id: 'u-1', name: 'You' };
const P_ALICE = { id: 'u-2', user_id: 'u-2', name: 'Alice' };
const P_BOB = { id: 'u-3', user_id: 'u-3', name: 'Bob' };

test('getCurrencyPrecision respects ISO decimal places', () => {
  assert.equal(getCurrencyPrecision('INR'), 2);
  assert.equal(getCurrencyPrecision('USD'), 2);
  assert.equal(getCurrencyPrecision('JPY'), 0);
  assert.equal(getCurrencyPrecision('KWD'), 3);
});

test('buildFinancialSplits allocates indivisible EQUAL splits deterministically to exact sum', () => {
  const res = buildFinancialSplits({
    amount: 100,
    currency: 'INR',
    participants: [P_YOU, P_ALICE, P_BOB],
    currentUserId: 'u-1',
    paidBy: [{ user_id: 'u-1', amount: 100 }],
    paidMethod: 'FULL',
    splitDetails: [],
    splitMethod: 'EQUAL',
    transactionType: 'EXPENSE',
  });

  assert.deepEqual(res.paid_by, [{ user_id: 'u-1', amount: 100 }]);
  assert.equal(res.split_details.length, 3);
  const totalSplitPaise = res.split_details.reduce((s, x) => s + Math.round(x.owed_amount * 100), 0);
  assert.equal(totalSplitPaise, 10000);
  assert.equal(res.split_details[0].owed_amount, 33.34);
  assert.equal(res.split_details[1].owed_amount, 33.33);
  assert.equal(res.split_details[2].owed_amount, 33.33);

  // Reordering participants allocates the extra 1 paise to the same lexicographically smallest ID (u-1)
  const reordered = buildFinancialSplits({
    amount: 100,
    currency: 'INR',
    participants: [P_BOB, P_ALICE, P_YOU],
    currentUserId: 'u-1',
    paidBy: [{ user_id: 'u-1', amount: 100 }],
    paidMethod: 'FULL',
    splitDetails: [],
    splitMethod: 'EQUAL',
    transactionType: 'EXPENSE',
  });
  const u1Share = reordered.split_details.find((x) => x.user_id === 'u-1')?.owed_amount;
  assert.equal(u1Share, 33.34);
});

test('buildFinancialSplits resolves "me" alias and multi-payer EXACT sums', () => {
  const res = buildFinancialSplits({
    amount: 250.5,
    currency: 'INR',
    participants: [P_YOU, P_ALICE],
    currentUserId: 'u-1',
    paidBy: [
      { user_id: 'me', amount: 150.5 },
      { user_id: 'u-2', amount: 100 },
    ],
    paidMethod: 'EXACT',
    splitDetails: [
      { user_id: 'u-1', owed_amount: 125.25, split_method: 'EXACT' },
      { user_id: 'u-2', owed_amount: 125.25, split_method: 'EXACT' },
    ],
    splitMethod: 'EXACT',
    transactionType: 'EXPENSE',
  });

  assert.deepEqual(res.paid_by, [
    { user_id: 'u-1', amount: 150.5 },
    { user_id: 'u-2', amount: 100 },
  ]);
  assert.equal(res.split_details[0].owed_amount, 125.25);
  assert.equal(res.split_details[1].owed_amount, 125.25);
});

test('buildFinancialSplits PERCENTAGE enforces exact 100% and handles uneven splits', () => {
  const res = buildFinancialSplits({
    amount: 100,
    currency: 'INR',
    participants: [P_YOU, P_ALICE],
    currentUserId: 'u-1',
    paidBy: [{ user_id: 'u-1', amount: 100 }],
    paidMethod: 'FULL',
    splitDetails: [
      { user_id: 'u-1', owed_amount: 0, percentage: 30, split_method: 'PERCENTAGE' },
      { user_id: 'u-2', owed_amount: 0, percentage: 70, split_method: 'PERCENTAGE' },
    ],
    splitMethod: 'PERCENTAGE',
    transactionType: 'EXPENSE',
  });

  assert.equal(res.split_details[0].owed_amount, 30);
  assert.equal(res.split_details[1].owed_amount, 70);
  assert.equal(res.split_details[0].percentage, 30);

  assert.throws(() => {
    buildFinancialSplits({
      amount: 100,
      currency: 'INR',
      participants: [P_YOU, P_ALICE],
      currentUserId: 'u-1',
      paidBy: [{ user_id: 'u-1', amount: 100 }],
      paidMethod: 'FULL',
      splitDetails: [
        { user_id: 'u-1', owed_amount: 0, percentage: 40, split_method: 'PERCENTAGE' },
        { user_id: 'u-2', owed_amount: 0, percentage: 40, split_method: 'PERCENTAGE' },
      ],
      splitMethod: 'PERCENTAGE',
      transactionType: 'EXPENSE',
    });
  }, /100%/);
});

test('SETTLEMENT enforces strict 1-to-1 payer/recipient and auto-resolves counterpart when splitDetails is empty', () => {
  const autoResolved = buildFinancialSplits({
    amount: 2000,
    currency: 'INR',
    participants: [P_YOU, P_ALICE],
    currentUserId: 'u-1',
    paidBy: [{ user_id: 'u-2', amount: 2000 }],
    paidMethod: 'FULL',
    splitDetails: [],
    splitMethod: 'EQUAL',
    transactionType: 'SETTLEMENT',
  });

  assert.deepEqual(autoResolved.paid_by, [{ user_id: 'u-2', amount: 2000 }]);
  assert.deepEqual(autoResolved.split_details, [
    { user_id: 'u-1', owed_amount: 2000, split_method: 'EQUAL', percentage: null },
  ]);

  // Self-settlement must be rejected
  assert.throws(() => {
    buildFinancialSplits({
      amount: 500,
      currency: 'INR',
      participants: [P_YOU, P_ALICE],
      currentUserId: 'u-1',
      paidBy: [{ user_id: 'u-1', amount: 500 }],
      paidMethod: 'FULL',
      splitDetails: [{ user_id: 'u-1', owed_amount: 500, split_method: 'EQUAL' }],
      splitMethod: 'EQUAL',
      transactionType: 'SETTLEMENT',
    });
  }, /one payer and one different recipient/i);

  // Multi-recipient settlement must be rejected
  assert.throws(() => {
    buildFinancialSplits({
      amount: 500,
      currency: 'INR',
      participants: [P_YOU, P_ALICE, P_BOB],
      currentUserId: 'u-1',
      paidBy: [{ user_id: 'u-1', amount: 500 }],
      paidMethod: 'FULL',
      splitDetails: [
        { user_id: 'u-2', owed_amount: 250, split_method: 'EXACT' },
        { user_id: 'u-3', owed_amount: 250, split_method: 'EXACT' },
      ],
      splitMethod: 'EXACT',
      transactionType: 'SETTLEMENT',
    });
  }, /one payer and one different recipient/i);
});

test('buildFinancialSplits rejects invalid amounts, mismatched sums, and missing members', () => {
  assert.throws(() => {
    buildFinancialSplits({
      amount: 0,
      currency: 'INR',
      participants: [P_YOU],
      currentUserId: 'u-1',
      paidBy: [],
      paidMethod: 'FULL',
      splitDetails: [],
      splitMethod: 'EQUAL',
      transactionType: 'EXPENSE',
    });
  }, /greater than zero/i);

  assert.throws(() => {
    buildFinancialSplits({
      amount: 100,
      currency: 'INR',
      participants: [P_YOU, P_ALICE],
      currentUserId: 'u-1',
      paidBy: [{ user_id: 'u-1', amount: 100 }],
      paidMethod: 'FULL',
      splitDetails: [
        { user_id: 'u-1', owed_amount: 50, split_method: 'EXACT' },
        { user_id: 'u-2', owed_amount: 40, split_method: 'EXACT' },
      ],
      splitMethod: 'EXACT',
      transactionType: 'EXPENSE',
    });
  }, /match the transaction total/i);

  assert.throws(() => {
    buildFinancialSplits({
      amount: 100,
      currency: 'INR',
      participants: [],
      currentUserId: 'u-1',
      paidBy: [],
      paidMethod: 'FULL',
      splitDetails: [],
      splitMethod: 'EQUAL',
      transactionType: 'EXPENSE',
    });
  }, /valid group members/i);
});

test('amountInputSchema & transactionSchema validate production form constraints', () => {
  assert.equal(amountInputSchema.safeParse('1250').success, true);
  assert.equal(amountInputSchema.safeParse('1250.50').success, true);
  assert.equal(amountInputSchema.safeParse('1250.555').success, false);
  assert.equal(amountInputSchema.safeParse('-10').success, false);
  assert.equal(amountInputSchema.safeParse('').success, false);

  const validTx = transactionSchema.safeParse({
    title: 'SIP Mutual Fund',
    amount: 5000,
    group_id: 'group-1',
    currency: 'INR',
    category: 'Mutual Funds',
    date: '2026-12-10T10:00:00.000Z',
    paid_by: [{ user_id: 'u-1', amount: 5000 }],
    split_details: [{ user_id: 'u-1', owed_amount: 5000, split_method: 'EQUAL' }],
    transaction_type: 'INVESTMENT',
    payment_method: 'UPI',
    attachment_ids: [],
    source: 'MANUAL',
  });
  assert.equal(validTx.success, true);

  const missingTitle = transactionSchema.safeParse({
    title: '',
    amount: 500,
    group_id: 'group-1',
    currency: 'INR',
    date: '2026-12-10T10:00:00.000Z',
    paid_by: [{ user_id: 'u-1', amount: 500 }],
    split_details: [{ user_id: 'u-1', owed_amount: 500, split_method: 'EQUAL' }],
    transaction_type: 'EXPENSE',
    payment_method: 'UPI',
    attachment_ids: [],
  });
  assert.equal(missingTitle.success, false);

  const tooManyDecimals = transactionSchema.safeParse({
    title: 'Coffee',
    amount: 100.123,
    group_id: 'group-1',
    currency: 'INR',
    date: '2026-12-10T10:00:00.000Z',
    paid_by: [{ user_id: 'u-1', amount: 100.123 }],
    split_details: [{ user_id: 'u-1', owed_amount: 100.123, split_method: 'EQUAL' }],
    transaction_type: 'EXPENSE',
    payment_method: 'UPI',
    attachment_ids: [],
  });
  assert.equal(tooManyDecimals.success, false);
});
