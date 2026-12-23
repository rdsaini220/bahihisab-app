import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePaymentScreenshot } from '@/features/ocr/helpers/receiptParser';
import { getNotificationTarget, normalizeNotificationData } from '@/features/notifications/utils/notificationTarget';
import {
  HOME_APP_SHORTCUTS,
  normalizeShortcutAction,
  resolveAppShortcutTarget,
} from '@/core/navigation/appShortcuts';
import {
  ROOT_NAVIGATION_NOT_READY,
  safeNavigateWithRetry,
  waitUntilNavigationReady,
} from '@/core/navigation/safeNavigate';
import { useShortcutStore } from '@/core/store/shortcut.store';
import {
  MAX_PERSISTED_CACHE_BYTES,
  serializeBoundedQueryCache,
} from '@/core/config/queryPersistence';
import { PATHS } from '@/core/navigation/paths';
import { routes } from '@/core/navigation/routes';

test('parsePaymentScreenshot parses Google Pay credit and debit receipts accurately', () => {
  const gpayCredit = parsePaymentScreenshot(
    [
      'Received from Mr Dk',
      '₹2,000',
      '14 Dec 2026 at 08:50 PM',
      'Google transaction ID',
      'CICAgKD12345',
    ].join('\n')
  );

  assert.ok(gpayCredit);
  assert.equal(gpayCredit.appSource, 'Google Pay');
  assert.equal(gpayCredit.type, 'CREDIT');
  assert.equal(gpayCredit.amount, '2000');

  const phonePeDebit = parsePaymentScreenshot(
    [
      '12:51 44.7 KB/s VoWiFi 100%',
      'Paid to Blinkit',
      '₹450.50',
      'PhonePe Transaction ID',
      'T2612140915223344',
      'UTR: 634812345678',
    ].join('\n')
  );

  assert.ok(phonePeDebit);
  assert.equal(phonePeDebit.appSource, 'PhonePe');
  assert.equal(phonePeDebit.type, 'DEBIT');
  assert.equal(phonePeDebit.amount, '450.50');
  assert.equal(parsePaymentScreenshot(null), null);
  assert.equal(parsePaymentScreenshot(''), null);
});

test('getNotificationTarget handles removed self, deleted groups, settlements, reminders, and stringified metadata', () => {
  const normalized = normalizeNotificationData({
    metadata: JSON.stringify({ group_id: 'g-1', transaction_id: 'tx-9' }),
    type: 'SETTLEMENT_CREATED',
  });
  assert.equal(normalized.group_id, 'g-1');
  assert.equal(normalized.transaction_id, 'tx-9');

  // Deleted group must safely route to Groups tab instead of 404 group detail
  const deletedGroupTarget = getNotificationTarget({
    type: 'GROUP_DELETED',
    group_id: 'g-dead',
  });
  assert.deepEqual(deletedGroupTarget.route, routes.tabs.groupFriend({ tab: 'groups' }));

  // Current user removed from group -> Groups tab; another member removed -> Group detail
  const selfRemoved = getNotificationTarget(
    { type: 'MEMBER_REMOVED', group_id: 'g-1', member_id: 'u-me' },
    'u-me'
  );
  assert.deepEqual(selfRemoved.route, routes.tabs.groupFriend({ tab: 'groups' }));

  const otherRemoved = getNotificationTarget(
    { type: 'MEMBER_REMOVED', group_id: 'g-1', member_id: 'u-other' },
    'u-me'
  );
  assert.deepEqual(otherRemoved.route, routes.group.detail('g-1'));

  // Active settlement transaction opens Transaction detail
  const settlementTarget = getNotificationTarget({
    type: 'SETTLEMENT_CREATED',
    transaction_id: 'tx-99',
    group_id: 'g-friend',
  });
  assert.deepEqual(
    settlementTarget.route,
    routes.transaction.detail('tx-99', { groupId: 'g-friend' })
  );
  assert.equal(settlementTarget.label, 'View Settlement');

  // Debt reminder with and without group_id
  const groupReminder = getNotificationTarget({
    type: 'DEBT_REMINDER_CREATED',
    group_id: 'g-1',
  });
  assert.deepEqual(groupReminder.route, routes.group.reminders('g-1'));

  const allReminders = getNotificationTarget({
    type: 'DEBT_REMINDER_DUE',
    group_id: 'null',
  });
  assert.equal(allReminders.route, routes.reminders.all);
});

test('appShortcuts configures 4 home launcher actions and redirects create-group/add-friend with returnToTransaction', () => {
  assert.equal(HOME_APP_SHORTCUTS.length, 4);
  assert.deepEqual(
    HOME_APP_SHORTCUTS.map((s) => s.action),
    ['add-transaction', 'scan-receipt', 'create-group', 'ask-bahiai']
  );

  assert.equal(normalizeShortcutAction('ADD_TRANSACTION'), 'add-transaction');
  assert.equal(normalizeShortcutAction(['create-group']), 'create-group');
  assert.equal(normalizeShortcutAction('unknown-item'), null);

  assert.deepEqual(resolveAppShortcutTarget('add-transaction'), routes.transaction.add());
  assert.deepEqual(resolveAppShortcutTarget('scan-receipt'), routes.ocr());
  assert.deepEqual(resolveAppShortcutTarget('create-group'), {
    pathname: PATHS.GROUP.CREATE,
    params: { returnToTransaction: 'true' },
  });
  assert.deepEqual(
    resolveAppShortcutTarget('add-friend'),
    routes.contacts.list({ mode: 'addFriend', returnToTransaction: 'true' })
  );
  assert.equal(resolveAppShortcutTarget('ask-bahiai'), routes.tabs.ai);
  assert.equal(resolveAppShortcutTarget('all-transactions'), routes.transaction.all);
  assert.equal(resolveAppShortcutTarget('unknown'), routes.tabs.home);

  useShortcutStore.getState().setPendingAction('create-group');
  assert.equal(useShortcutStore.getState().consumePendingAction(), 'create-group');
  assert.equal(useShortcutStore.getState().consumePendingAction(), null);
});

test('safeNavigateWithRetry & waitUntilNavigationReady recover from Root Layout mount race', async () => {
  let checks = 0;
  const ready = await waitUntilNavigationReady(() => {
    checks += 1;
    return checks >= 2;
  }, 1000, 1);
  assert.equal(ready, true);
  assert.equal(checks, 2);

  let attempts = 0;
  let navigated = false;
  const succeeded = await safeNavigateWithRetry(() => {
    attempts += 1;
    if (attempts === 1) {
      throw new Error(ROOT_NAVIGATION_NOT_READY);
    }
    navigated = true;
  }, 3, 1);
  assert.equal(succeeded, true);
  assert.equal(attempts, 2);
  assert.equal(navigated, true);

  const exhausted = await safeNavigateWithRetry(() => {
    throw new Error(ROOT_NAVIGATION_NOT_READY);
  }, 2, 1);
  assert.equal(exhausted, false);

  await assert.rejects(
    () =>
      safeNavigateWithRetry(() => {
        throw new Error('Unexpected navigation failure');
      }, 3, 1),
    /Unexpected navigation failure/
  );
});

test('serializeBoundedQueryCache enforces byte cap by evicting largest queries first', () => {
  const sampleState: Parameters<typeof serializeBoundedQueryCache>[0] = {
    mutations: [],
    queries: [
      {
        queryKey: ['categories'],
        queryHash: '["categories"]',
        state: {
          status: 'success',
          data: ['Food', 'Travel'],
          dataUpdateCount: 1,
          dataUpdatedAt: 1000,
          error: null,
          errorUpdateCount: 0,
          errorUpdatedAt: 0,
          fetchFailureCount: 0,
          fetchFailureReason: null,
          fetchMeta: null,
          isInvalidated: false,
          fetchStatus: 'idle',
        },
      },
      {
        queryKey: ['dashboard'],
        queryHash: '["dashboard"]',
        state: {
          status: 'success',
          data: { blob: 'x'.repeat(2000) },
          dataUpdateCount: 1,
          dataUpdatedAt: 1000,
          error: null,
          errorUpdateCount: 0,
          errorUpdatedAt: 0,
          fetchFailureCount: 0,
          fetchFailureReason: null,
          fetchMeta: null,
          isInvalidated: false,
          fetchStatus: 'idle',
        },
      },
    ],
  };

  const bounded = serializeBoundedQueryCache(sampleState, 123456, 700);
  assert.ok(bounded);
  assert.ok(Buffer.byteLength(bounded, 'utf8') <= 700);
  const parsed = JSON.parse(bounded) as { state: { queries: { queryKey: string[] }[] } };
  assert.equal(parsed.state.queries.length, 1);
  assert.deepEqual(parsed.state.queries[0].queryKey, ['categories']);

  const multilingualState = {
    ...sampleState,
    queries: [
      sampleState.queries[0],
      {
        ...sampleState.queries[1],
        state: { ...sampleState.queries[1].state, data: 'खर्च 🧾 café'.repeat(5) },
      },
    ],
  };
  const fullJson = JSON.stringify({ timestamp: 123456, state: multilingualState });
  const fullBytes = Buffer.byteLength(fullJson, 'utf8');
  assert.equal(fullJson, serializeBoundedQueryCache(multilingualState, 123456, fullBytes));
  const trimmed = serializeBoundedQueryCache(multilingualState, 123456, fullBytes - 1);
  assert.ok(trimmed);
  assert.ok(Buffer.byteLength(trimmed, 'utf8') < fullBytes);
  assert.deepEqual(JSON.parse(trimmed).state.queries, [sampleState.queries[0]]);

  assert.equal(serializeBoundedQueryCache(sampleState, 123456, 50), null);
  assert.equal(MAX_PERSISTED_CACHE_BYTES, 64 * 1024);
});

test('withAppShortcuts generates trampoline target and iOS Linking cold-start hook cleanly', () => {
  // Resolve relative to project root whether executing from tests/ or .tmp-test/tests/
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const plugin = require(require('node:path').resolve(process.cwd(), 'plugins/withAppShortcuts.js'));

  const xml: string = plugin.buildShortcutsXml('bahipen', 'com.bahipen');
  assert.match(xml, /android:targetClass="com\.bahipen\.ShortcutReceiverActivity"/);
  assert.ok(!xml.includes('com.bahipen.MainActivity'));

  const receiverKt: string = plugin.getShortcutReceiverActivitySource('com.bahipen', 'bahipen');
  assert.match(receiverKt, /incomingUri\.scheme == "bahipen"/);
  assert.match(receiverKt, /incomingUri\.host == "shortcut"/);
  assert.match(receiverKt, /Intent\.FLAG_ACTIVITY_SINGLE_TOP/);
  assert.ok(!receiverKt.includes('Intent.FLAG_ACTIVITY_CLEAR_TASK'));

  const baseAppDelegate = [
    'public class AppDelegate: ExpoAppDelegate {',
    '  var window: UIWindow?',
    '    factory.startReactNative(',
    '      launchOptions: launchOptions)',
    '    return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
    '  // Universal Links',
    '}',
  ].join('\n');

  const once = plugin.applyIosAppDelegateShortcuts(baseAppDelegate, 'bahipen');
  assert.match(once, /super\.application\(application, open: shortcutUrl, options: \[:\]\)/);
  assert.match(once, /handledLaunchShortcutType/);

  const twice = plugin.applyIosAppDelegateShortcuts(once, 'bahipen-staging');
  assert.match(twice, /bahipen-staging:\/\/shortcut\//);
  assert.ok(!twice.includes('bahipen:\/\/shortcut/'));
});
