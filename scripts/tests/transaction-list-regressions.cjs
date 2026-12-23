/* global __dirname */
/* Logic regressions only; native scroll performance still requires a release-device test.
 * Run with: node --test scripts/tests/transaction-list-regressions.cjs
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function loadSource(relativePath, mocks) {
  const filename = path.resolve(__dirname, '../..', relativePath);
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
    fileName: filename,
  });
  const exports = {};
  vm.runInNewContext(
    outputText,
    {
      exports,
      require: (name) => {
        assert.ok(name in mocks, `Missing mock: ${name}`);
        return mocks[name];
      },
    },
    { filename }
  );
  return exports;
}

function deleteHarness(mutateAsync) {
  const dialogs = [];
  const saved = [];
  const hooks = loadSource('src/features/transaction-details/hooks/useTransactionDetails.ts', {
    react: { useCallback: (callback) => callback, useRef: (current) => ({ current }) },
    '@/core/hooks/useAppQuery': {
      useAppMutation: (options) => {
        assert.equal(options.showErrorToast, true);
        assert.equal(options.endpoint({ id: 'a' }), '/transactions/a');
        return { mutateAsync, isPending: false };
      },
    },
    '@/core/alert-dialog/useAppDialogStore': {
      useAppDialogStore: (select) => select({ show: (dialog) => dialogs.push(dialog) }),
    },
    '@/features/add-transaction/hooks/useInvalidateOnTransaction': {
      useInvalidateOnTransaction: () => ({ onTransactionSaved: (options) => saved.push(options) }),
    },
    '@/core/store/auth.store': { useAuthStore: (select) => select({ user: { id: 'me' } }) },
  });
  return { ...hooks.useTransactionDeleteAction(), dialogs, saved };
}

const transaction = (id) => ({
  id,
  group_id: 'group',
  group_type: 'FRIEND',
  transaction_type: 'EXPENSE',
  paid_by: [{ user_id: 'friend', amount: 10 }],
  split_details: [{ user_id: 'me', percentage: null }],
});

test('confirmation captures the selected transaction even after another row is rendered', async () => {
  const requests = [];
  const h = deleteHarness(async (variables) => requests.push(variables.id));
  h.promptDelete({ transaction: transaction('first') });
  const selectedConfirmation = h.dialogs[0].onConfirm;
  h.promptDelete({ transaction: transaction('second') });
  await selectedConfirmation();
  assert.deepEqual(requests, ['first']);
  assert.equal(h.saved[0].transaction.id, 'first');
  assert.equal(h.saved[0].friendId, 'friend');
  assert.equal(h.saved[0].transaction.split_details[0].percentage, 0);
});

test('duplicate confirms issue one DELETE and one cache update', async () => {
  let resolve;
  let requests = 0;
  const h = deleteHarness(() => {
    requests++;
    return new Promise((done) => {
      resolve = done;
    });
  });
  h.promptDelete({ transaction: transaction('a') });
  const first = h.dialogs[0].onConfirm();
  await h.dialogs[0].onConfirm();
  assert.equal(requests, 1);
  resolve();
  await first;
  assert.equal(h.saved.length, 1);
});

test('failed deletion preserves caches and releases the guard for retry', async () => {
  let requests = 0;
  const h = deleteHarness(async () => {
    if (++requests === 1) throw new Error('offline');
  });
  h.promptDelete({ transaction: transaction('a') });
  await h.dialogs[0].onConfirm();
  assert.equal(h.saved.length, 0);
  h.promptDelete({ transaction: transaction('a'), friendId: 'explicit-friend' });
  await h.dialogs[1].onConfirm();
  assert.equal(h.saved[0].friendId, 'explicit-friend');
});

test('transaction and header keys survive removal and reordering', () => {
  const { detailsListKeyExtractor: key } = loadSource(
    'src/features/group-details/components/common/DetailsFlashList.ts',
    { '@/components/ui/organisms/AppFlashList': { AppFlashList: {} } }
  );
  const a = { type: 'transaction_item', data: transaction('a') };
  const b = { type: 'transaction_item', data: transaction('b') };
  assert.equal(key([a, b][1]), key([b][0]));
  assert.notEqual(key(a), key(b));
  assert.notEqual(
    key({ type: 'transaction_header', title: 'October' }),
    key({ type: 'transaction_header', title: 'September' })
  );
});

test('recycling an open swipe row resets its position and clears the active row', () => {
  const effects = [];
  let resets = 0;
  const methods = { reset: () => resets++, close: () => {} };
  const dragged = { current: false };
  const react = {
    createElement: (type, props) => ({ type, props }),
    useCallback: (callback) => callback,
    useMemo: (factory) => factory(),
    useRef: (initial) => (initial === null ? { current: methods } : dragged),
    useLayoutEffect: (effect, deps) => effects.push({ effect, deps }),
  };
  react.default = react;
  const row = loadSource('src/components/primitives/swipeable/SwipeableRow.tsx', {
    react,
    'react-native': { StyleSheet: { create: (styles) => styles }, Pressable: {} },
    'react-native-gesture-handler/ReanimatedSwipeable': {},
    'react-native-reanimated': {},
    '@expo/vector-icons': {},
    'expo-haptics': { impactAsync: async () => {}, ImpactFeedbackStyle: { Light: 'light' } },
    '@/core/hooks/useTheme': {
      useTheme: () => ({ colors: { background: 'screen', dark: { background: 'dark-screen' } } }),
    },
  });
  const first = row.SwipeableRow({ itemKey: 'a', onDelete: () => {} });
  const cleanup = effects[0].effect();
  assert.equal(resets, 0, 'Closed rows need no UI-thread reset');
  assert.equal(first.props.childrenContainerStyle.backgroundColor, 'screen');
  first.props.onSwipeableOpenStartDrag();
  assert.equal(row.hasActiveSwipeableRow(), false, 'Partial drags are not yet open rows');
  assert.equal(row.closeActiveSwipeableRow(), false, 'Scroll must not snap a pending drag closed');
  first.props.onSwipeableWillOpen();
  assert.equal(row.hasActiveSwipeableRow(), true);
  row.SwipeableRow({ itemKey: 'b', onDelete: () => {} });
  assert.notEqual(effects[0].deps[0], effects[1].deps[0]);
  cleanup();
  effects[1].effect();
  assert.equal(resets, 1);
  assert.equal(row.hasActiveSwipeableRow(), false);
});

test('deletion removes obsolete detail/history caches without refetching deleted endpoints', () => {
  const { QueryClient } = require('@tanstack/react-query');
  const client = new QueryClient();
  const detailKey = ['transactionDetail', 'a'];
  const historyKey = ['transactionHistory', 'a'];
  client.setQueryData(detailKey, transaction('a'));
  client.setQueryData(historyKey, []);
  client.setQueryData(['transactionDetail', 'b'], transaction('b'));
  const invalidated = [];
  client.invalidateQueries = (options) => {
    invalidated.push(options.queryKey);
    return Promise.resolve();
  };
  const { invalidateOnTransaction } = loadSource(
    'src/features/add-transaction/hooks/useInvalidateOnTransaction.ts',
    {
      react: {},
      '@tanstack/react-query': {},
      '@/core/constants/queryKeys': loadSource('src/core/constants/queryKeys.ts', {}),
      '@/features/group-details/hooks/useGroupDetails': {
        groupDetailsQueryKeys: new Proxy({}, { get: (_, name) => (id) => [name, id] }),
      },
      '@/core/hooks/useAppQClient': { updateQueryCache: () => {} },
      '@/features/transaction-details/hooks/useTransactionDetails': {
        transactionDetailsQueryKeys: { detail: (id) => ['transactionDetail', id] },
      },
      '@/features/transaction-details/hooks/useTransactionHistory': {
        transactionHistoryQueryKeys: { byTransaction: (id) => ['transactionHistory', id] },
      },
      '@/core/store/auth.store': {},
    }
  );
  invalidateOnTransaction(client, { transaction: transaction('a'), action: 'delete' });
  assert.equal(client.getQueryData(detailKey), undefined);
  assert.equal(client.getQueryData(historyKey), undefined);
  assert.equal(client.getQueryData(['transactionDetail', 'b']).id, 'b');
  assert.equal(
    invalidated.some(
      (key) => key?.[0] === 'transactionDetail' || key?.[0] === 'transactionHistory'
    ),
    false
  );
  client.clear();
});

test('feed lists disable automatic scroll anchoring while honoring explicit overrides', () => {
  const react = { createElement: (type, props) => ({ type, props }) };
  react.default = react;
  const { AppFlashList } = loadSource('src/components/ui/organisms/AppFlashList/index.tsx', {
    react,
    'react-native': { useWindowDimensions: () => ({ height: 800 }) },
    '@shopify/flash-list': { FlashList: {} },
  });
  const feed = AppFlashList({ data: [], renderItem: () => null });
  assert.equal(feed.props.maintainVisibleContentPosition.disabled, true);
  assert.equal(feed.props.drawDistance, 4800);
  const custom = AppFlashList({
    data: [],
    drawDistance: 250,
    maintainVisibleContentPosition: { disabled: false },
  });
  assert.equal(custom.props.maintainVisibleContentPosition.disabled, false);
  assert.equal(custom.props.drawDistance, 250);
});

test('cached number formatters preserve grouping, decimals, signs, and currency output', () => {
  const { formatNumber } = loadSource('src/utils/formatNumber.ts', {});
  for (const locale of ['en-IN', 'en-US', 'de-DE']) {
    for (const decimals of [0, 2, 4]) {
      for (const trim of [true, false]) {
        for (const value of [0, 10.12345, 1000, 1234567.89, -9876.54]) {
          const magnitude = Math.abs(value).toLocaleString(locale, {
            minimumFractionDigits: trim ? 0 : decimals,
            maximumFractionDigits: decimals,
          });
          assert.equal(
            formatNumber(value, { locale, decimals, trim, currency: '₹' }),
            `${value < 0 ? '-' : ''}₹${magnitude}`
          );
        }
      }
    }
  }
  assert.equal(formatNumber(1500, { compact: true, currency: '₹' }), '₹1.5K');
  assert.equal(formatNumber(15, { sign: true, comma: false }), '+15');
  assert.equal(formatNumber(null), '0');
});

test('transaction presentation keeps settlement direction and caches unchanged API objects', () => {
  const numbers = loadSource('src/utils/formatNumber.ts', {});
  const dates = loadSource('src/features/group-details/utils/formatDate.ts', {});
  const theme = loadSource('src/core/theme/colors.ts', {});
  const ledger = loadSource('src/core/constants/ledgerConfig.ts', { '@/core/theme/colors': theme });
  const { getTransactionRowPresentation: present } = loadSource(
    'src/features/group-details/utils/transactionRowPresentation.ts',
    {
      '@/utils/formatNumber': numbers,
      './formatDate': dates,
      '@/core/constants/ledgerConfig': ledger,
    }
  );
  const paid = {
    ...transaction('settlement'),
    amount: 500,
    date: '2026-10-04T10:00:00',
    transaction_type: 'SETTLEMENT',
    paid_by: [{ user_id: 'me', amount: 500 }],
    split_details: [{ user_id: 'friend', owed_amount: 500, percentage: 100 }],
  };
  const payerView = present(paid, 'me');
  assert.equal(payerView.statusText, 'You pay');
  assert.equal(payerView.amountColor, 'text-expense');
  assert.equal(payerView.amountLabel, '₹500');
  assert.equal(present(paid, 'me'), payerView);
  const receiverView = present(paid, 'friend', 'me');
  assert.equal(receiverView.statusText, 'You get');
  assert.equal(receiverView.amountColor, 'text-income');
  assert.equal(present({ ...paid, amount: 750 }, 'me').amountLabel, '₹750');

  // Single payer transactions: if paid by me -> text-expense, if received by me -> text-income
  const soloIncomeInExpenseGroup = {
    ...transaction('solo_income'),
    amount: 1000,
    date: '2026-10-04T10:00:00',
    group_type: 'EXPENSE',
    transaction_type: 'INCOME',
    paid_by: [{ user_id: 'me', amount: 1000, name: 'You' }],
    split_details: [{ user_id: 'me', owed_amount: 1000, percentage: 100, name: 'You', split_method: 'EQUAL' }],
  };
  assert.equal(present(soloIncomeInExpenseGroup, 'me').amountColor, 'text-income');

  const soloExpenseInIncomeGroup = {
    ...transaction('solo_expense'),
    amount: 500,
    date: '2026-10-04T10:00:00',
    group_type: 'INCOME',
    transaction_type: 'EXPENSE',
    paid_by: [{ user_id: 'me', amount: 500, name: 'You' }],
    split_details: [{ user_id: 'me', owed_amount: 500, percentage: 100, name: 'You', split_method: 'EQUAL' }],
  };
  assert.equal(present(soloExpenseInIncomeGroup, 'me').amountColor, 'text-expense');

  // Shared income in group -> text-foreground (group total is neutral, status text shows individual position)
  const sharedIncomeReceivedByMe = {
    ...soloIncomeInExpenseGroup,
    split_details: [
      { user_id: 'me', owed_amount: 500, percentage: 50, name: 'You', split_method: 'EQUAL' },
      { user_id: 'other', owed_amount: 500, percentage: 50, name: 'Other', split_method: 'EQUAL' },
    ],
  };
  assert.equal(present(sharedIncomeReceivedByMe, 'me').amountColor, 'text-foreground');

  // Shared expense in group -> text-foreground (group total is neutral, status text shows individual position)
  const sharedExpensePaidByMe = {
    ...transaction('shared_expense'),
    amount: 5000,
    date: '2026-10-04T10:00:00',
    group_type: 'EXPENSE',
    transaction_type: 'EXPENSE',
    paid_by: [{ user_id: 'me', amount: 5000, name: 'You' }],
    split_details: [
      { user_id: 'me', owed_amount: 2500, percentage: 50, name: 'You', split_method: 'EQUAL' },
      { user_id: 'other', owed_amount: 2500, percentage: 50, name: 'Other', split_method: 'EQUAL' },
    ],
  };
  assert.equal(present(sharedExpensePaidByMe, 'me').amountColor, 'text-foreground');

  // Transaction paid by other -> text-foreground
  const expensePaidByOther = {
    ...sharedExpensePaidByMe,
    paid_by: [{ user_id: 'other', amount: 5000, name: 'Other' }],
  };
  assert.equal(present(expensePaidByOther, 'me').amountColor, 'text-foreground');
});

test('parseFlexibleDate accurately parses OCR date and time formats including PhonePe and GPay receipts', () => {
  const { parseFlexibleDate } = loadSource('src/utils/contactHelper.ts', {
    '@/core/lib/logger': { logger: { error: () => {}, info: () => {}, warn: () => {} } },
  });

  const parsed1 = parseFlexibleDate('01:02 pm on 20 Sept 2026');
  assert.ok(parsed1);
  assert.equal(parsed1.getFullYear(), 2026);
  assert.equal(parsed1.getMonth(), 8); // September is 0-indexed (8)
  assert.equal(parsed1.getDate(), 20);
  assert.equal(parsed1.getHours(), 13);
  assert.equal(parsed1.getMinutes(), 2);

  const parsed2 = parseFlexibleDate('20 Sept 2026 at 01:02 PM');
  assert.ok(parsed2);
  assert.equal(parsed2.getFullYear(), 2026);
  assert.equal(parsed2.getMonth(), 8);
  assert.equal(parsed2.getDate(), 20);
  assert.equal(parsed2.getHours(), 13);
  assert.equal(parsed2.getMinutes(), 2);

  const parsed3 = parseFlexibleDate('20th Sept 2026');
  assert.ok(parsed3);
  assert.equal(parsed3.getFullYear(), 2026);
  assert.equal(parsed3.getMonth(), 8);
  assert.equal(parsed3.getDate(), 20);

  const parsed4 = parseFlexibleDate('20/09/2026');
  assert.ok(parsed4);
  assert.equal(parsed4.getFullYear(), 2026);
  assert.equal(parsed4.getMonth(), 8);
  assert.equal(parsed4.getDate(), 20);
});
