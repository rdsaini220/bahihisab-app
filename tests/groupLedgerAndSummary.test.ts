import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveBalancesFromLedger,
  getGroupDetailsSummary,
  groupTransactionsByMonth,
} from '@/features/group-details/utils/groupDetailsHelper';
import { getGroupCardDisplayInfo } from '@/features/groups/utils/groupCardHelper';
import { getTransactionRowPresentation } from '@/features/group-details/utils/transactionRowPresentation';
import { buildSummaryTransactionsFeed } from '@/features/group-details/utils/buildTabFeed';
import { buildStatDrillDownQuery } from '@/features/reports/utils/reportHelpers';
import { getQueryPolicyOptions } from '@/core/config/queryPolicies';
import { shouldRefetchOnFocus } from '@/core/hooks/useRefreshOnFocus';
import { queryKeys } from '@/core/constants/queryKeys';
import {
  findCachedGroupFromLists,
  groupDetailsQueryKeys,
} from '@/features/group-details/hooks/useGroupDetails';
import {
  calculateRemainingFeedDistance,
  getLastPagePrefetchThreshold,
  shouldTriggerFeedPrefetch,
} from '@/features/group-details/utils/feedScrollHelpers';
import { createInfiniteNextPageParam } from '@/core/hooks/useAppQuery';
import { invalidateOnTransaction } from '@/features/add-transaction/hooks/useInvalidateOnTransaction';
import { QueryClient } from '@tanstack/react-query';
import { GroupItem, GroupType } from '@/features/groups/types';
import { TransactionItem } from '@/types/transactions';

function makeGroup(overrides: Partial<GroupItem>): GroupItem {
  return {
    id: 'g-1',
    name: 'Test Group',
    description: '',
    avatar: null,
    group_type: GroupType.SHARED,
    currency: 'INR',
    organization_id: null,
    total_group_spend: 0,
    total_group_income: 0,
    total_group_investment: 0,
    total_members: 1,
    my_net_balance: 0,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

test('getGroupDetailsSummary resolves pure Investment, Income, Expense, Mixed, and Friend flows', () => {
  const pureInvest = getGroupDetailsSummary('SHARED', undefined, 0, 0, 0, 0, 14500);
  assert.equal(pureInvest.summaryTitle, 'Total Invested');
  assert.equal(pureInvest.summaryAmount, 14500);
  assert.equal(pureInvest.summaryColor, 'text-investment');
  assert.equal(pureInvest.primaryFlow, 'INVESTMENT');

  const pureIncome = getGroupDetailsSummary('SHARED', undefined, 0, 0, 90000, 0, 0);
  assert.equal(pureIncome.summaryTitle, 'Total Income');
  assert.equal(pureIncome.summaryColor, 'text-income');
  assert.equal(pureIncome.primaryFlow, 'INCOME');

  const mixed = getGroupDetailsSummary('SHARED', undefined, 0, 5000, 90000, 0, 14500);
  assert.equal(mixed.primaryFlow, 'MIXED');
  assert.equal(mixed.summaryTitle, 'Total Spending');
  assert.equal(mixed.secondaryTitle, 'Total Income');
  assert.equal(mixed.secondaryAmount, 90000);
  assert.deepEqual(mixed.breakdown, { income: 90000, expense: 5000, investment: 14500 });

  const friendGet = getGroupDetailsSummary('FRIEND', 'YOU_GET', 2500, 0);
  assert.equal(friendGet.summaryTitle, 'You Get');
  assert.equal(friendGet.summaryAmount, 2500);
  assert.equal(friendGet.primaryFlow, 'SETTLEMENT');

  const friendSettled = getGroupDetailsSummary('FRIEND', 'SETTLED', 0, 0);
  assert.equal(friendSettled.summaryTitle, 'Settled Up');
});

test('getGroupCardDisplayInfo handles backend display fields and guards against stale Total Spend', () => {
  const invGroup = makeGroup({
    id: 'g-inv',
    name: 'My Investment',
    total_group_spend: 0,
    total_group_investment: 14500,
    display_amount: 14500,
    display_label: 'Total Invested',
  });
  const invDisplay = getGroupCardDisplayInfo(invGroup);
  assert.equal(invDisplay.balanceText, 'Total Invested');
  assert.equal(invDisplay.amountLabel, '₹14.5K');

  // Stale backend label "Total Spend" with zero actual spend and active investment must fall back to "Total Invested"
  const staleInvGroup = makeGroup({
    id: 'g-stale-inv',
    name: 'My Investment Stale',
    total_group_spend: 0,
    total_group_investment: 1000,
    display_amount: 1000,
    display_label: 'Total Spend',
  });
  const staleInvDisplay = getGroupCardDisplayInfo(staleInvGroup);
  assert.equal(staleInvDisplay.balanceText, 'Total Invested');
  assert.equal(staleInvDisplay.amountLabel, '₹1K');

  // Stale zero spend with active income must fall back to "Total Income"
  const staleIncomeGroup = makeGroup({
    id: 'g-stale-inc',
    name: 'My Salary',
    total_group_spend: 0,
    total_group_income: 90000,
    display_amount: 0,
    display_label: 'Total Spend',
  });
  const staleIncDisplay = getGroupCardDisplayInfo(staleIncomeGroup);
  assert.equal(staleIncDisplay.balanceText, 'Total Income');
  assert.equal(staleIncDisplay.amountLabel, '₹90K');

  // Pure empty group shows No Activity
  const emptyGroup = makeGroup({ id: 'g-empty', name: 'Empty' });
  const emptyDisplay = getGroupCardDisplayInfo(emptyGroup);
  assert.equal(emptyDisplay.balanceText, 'No Activity');
  assert.equal(emptyDisplay.amountLabel, '₹0');
});

test('deriveBalancesFromLedger computes creditor/debtor balances without over-allocation', () => {
  const { balances, overallStatus } = deriveBalancesFromLedger(
    [
      { user_id: 'me', name: 'You', net_balance: 300 },
      { user_id: 'u2', name: 'Alice', net_balance: -200 },
      { user_id: 'u3', name: 'Bob', net_balance: -100 },
    ],
    'me'
  );

  assert.equal(balances.length, 2);
  assert.equal(balances[0].status, 'YOU_GET');
  assert.equal(balances[0].amount, 200);
  assert.equal(balances[1].amount, 100);
  assert.equal(overallStatus, 'Overall, You Get ₹300');

  const settled = deriveBalancesFromLedger(
    [
      { user_id: 'me', name: 'You', net_balance: 0 },
      { user_id: 'u2', name: 'Alice', net_balance: 0 },
    ],
    'me'
  );
  assert.equal(settled.balances.length, 0);
  assert.equal(settled.overallStatus, 'You are all settled up.');
});

test('getTransactionRowPresentation and buildSummaryTransactionsFeed handle Self, Group, and Friend rows', () => {
  const baseTx: TransactionItem = {
    id: 'tx-1',
    title: 'SIP',
    description: '',
    category: 'Mutual Funds',
    created_by: 'me',
    amount: 5000,
    currency: 'INR',
    date: '2026-12-10T15:42:00Z',
    group_id: 'g-1',
    group_name: 'My Investment',
    group_type: 'SHARED',
    transaction_type: 'INVESTMENT',
    payment_method: 'UPI',
    paid_by: [{ user_id: 'me', name: 'You', amount: 5000 }],
    split_details: [
      { user_id: 'me', name: 'You', owed_amount: 5000, split_method: 'EQUAL', percentage: 100 },
    ],
    created_at: '2026-12-10T15:42:00Z',
    updated_at: '2026-12-10T15:42:00Z',
  };

  const invRow = getTransactionRowPresentation(baseTx, 'me');
  assert.equal(invRow.amountColor, 'text-foreground');
  assert.equal(invRow.actionLabel, 'Paid by');
  assert.equal(invRow.payerName, 'You');

  const incomeRow = getTransactionRowPresentation(
    { ...baseTx, id: 'tx-2', title: 'Salary', transaction_type: 'INCOME' },
    'me'
  );
  assert.equal(incomeRow.amountColor, 'text-income');
  assert.equal(incomeRow.actionLabel, 'Received by');

  const friendSettlementRow = getTransactionRowPresentation(
    {
      ...baseTx,
      id: 'tx-3',
      title: 'Received from Mr_Dk',
      group_type: 'FRIEND',
      transaction_type: 'SETTLEMENT',
      paid_by: [{ user_id: 'dk', name: 'Mr_Dk', amount: 2000 }],
      split_details: [
        { user_id: 'me', name: 'You', owed_amount: 2000, split_method: 'EQUAL', percentage: 100 },
      ],
      amount: 2000,
    },
    'me',
    'dk'
  );
  assert.equal(friendSettlementRow.isSettlement, true);
  assert.equal(friendSettlementRow.statusText, 'you received');
  assert.equal(friendSettlementRow.amountColor, 'text-income');

  assert.deepEqual(
    buildSummaryTransactionsFeed({
      isLoading: true,
      transactions: [],
      groupedTransactions: [],
      myId: 'me',
    }),
    [{ type: 'transaction_loading' }]
  );

  assert.deepEqual(
    buildSummaryTransactionsFeed({
      isLoading: false,
      transactions: [],
      groupedTransactions: [],
      myId: 'me',
    }),
    [{ type: 'transaction_empty' }]
  );

  const grouped = groupTransactionsByMonth([baseTx]);
  const feed = buildSummaryTransactionsFeed({
    isLoading: false,
    transactions: [baseTx],
    groupedTransactions: grouped,
    myId: 'me',
  });
  assert.equal(feed[0].type, 'transaction_header');
  assert.equal(feed[1].type, 'transaction_item');
});

test('buildStatDrillDownQuery scopes settlement direction to personal reports only', () => {
  const personalSettled = buildStatDrillDownQuery('SETTLED_RECEIVED', 500, {
    periodLabel: 'Dec 2026',
  }) as { transactionType?: string; settlementDirection?: string };
  assert.equal(personalSettled.transactionType, 'SETTLEMENT');
  assert.equal(personalSettled.settlementDirection, 'RECEIVED');

  const groupSettled = buildStatDrillDownQuery('SETTLED_PAID', 500, {
    groupId: 'grp-1',
    groupName: 'Goa Trip',
    periodLabel: 'Dec 2026',
  }) as { transactionType?: string; settlementDirection?: string };
  assert.equal(groupSettled.transactionType, 'SETTLEMENT');
  assert.equal(groupSettled.settlementDirection, undefined);
});

test('list & detail policies enable mount refetch when invalidated and useRefreshOnFocus refetches invalidated cache', () => {
  assert.equal(getQueryPolicyOptions('list').refetchOnMount, true);
  assert.equal(getQueryPolicyOptions('detail').refetchOnMount, true);

  // Even on first focus, an invalidated idle query must refetch (prevents stale cache when screens mount)
  assert.equal(
    shouldRefetchOnFocus({
      queryState: { isInvalidated: true, dataUpdatedAt: Date.now(), fetchStatus: 'idle' },
      staleTime: 300_000,
      isFirstFocus: true,
    }),
    true
  );

  // Skip double-fetch when already in flight or freshly mounted non-invalidated
  assert.equal(
    shouldRefetchOnFocus({
      queryState: { isInvalidated: true, dataUpdatedAt: Date.now(), fetchStatus: 'fetching' },
      staleTime: 300_000,
      isFirstFocus: false,
    }),
    false
  );
  assert.equal(
    shouldRefetchOnFocus({
      queryState: { isInvalidated: false, dataUpdatedAt: Date.now(), fetchStatus: 'idle' },
      staleTime: 300_000,
      isFirstFocus: true,
    }),
    false
  );

  // Refetch on subsequent focus once staleTime elapses
  const now = 1_000_000;
  assert.equal(
    shouldRefetchOnFocus({
      queryState: { isInvalidated: false, dataUpdatedAt: now - 300_000, fetchStatus: 'idle' },
      staleTime: 300_000,
      isFirstFocus: false,
      now,
    }),
    true
  );
});

test('invalidateOnTransaction marks group list, myGroups, group summary, balances, ledger, and friend caches invalid', () => {
  const client = new QueryClient();
  const groupId = 'grp-123';
  const friendId = 'user-dk';

  const cachedKeys = [
    queryKeys.groups,
    queryKeys.myGroups,
    queryKeys.dashboard,
    [...queryKeys.friendsList, 'active'],
    queryKeys.myFriends,
    groupDetailsQueryKeys.groupDetails(groupId),
    groupDetailsQueryKeys.groupBalances(groupId),
    [...groupDetailsQueryKeys.groupLedger(groupId), 'all', 'all'],
    groupDetailsQueryKeys.friendLedger(friendId, groupId),
  ];

  for (const key of cachedKeys) {
    client.setQueryData(key, { seeded: true });
  }

  const tx: TransactionItem = {
    id: 'tx-added',
    title: 'Lunch',
    description: '',
    amount: 600,
    currency: 'INR',
    date: '2026-12-16T10:00:00Z',
    category: 'Food',
    group_id: groupId,
    group_name: 'Goa Trip',
    group_type: 'SHARED',
    created_by: 'me',
    transaction_type: 'EXPENSE',
    payment_method: 'UPI',
    paid_by: [{ user_id: 'me', amount: 600, name: 'You' }],
    split_details: [
      { user_id: 'me', name: 'You', owed_amount: 300, percentage: 50, split_method: 'EQUAL' },
      { user_id: friendId, name: 'Mr_Dk', owed_amount: 300, percentage: 50, split_method: 'EQUAL' },
    ],
    created_at: '2026-12-16T10:00:00Z',
    updated_at: '2026-12-16T10:00:00Z',
  };

  invalidateOnTransaction(client, {
    transaction: tx,
    groupId,
    groupType: 'SHARED',
    friendId: null,
    action: 'add',
  });

  for (const key of cachedKeys) {
    const state = client.getQueryState(key);
    assert.equal(
      state?.isInvalidated,
      true,
      `Expected query ${JSON.stringify(key)} to be invalidated`
    );
  }

  // Personal (Self) solo expense must NOT invalidate friend or debt-reminder caches unnecessarily
  const soloClient = new QueryClient();
  const soloGroupId = 'grp-self';
  soloClient.setQueryData(queryKeys.groups, { seeded: true });
  soloClient.setQueryData(groupDetailsQueryKeys.groupDetails(soloGroupId), { seeded: true });
  soloClient.setQueryData([...queryKeys.friendsList, 'active'], { seeded: true });
  soloClient.setQueryData(queryKeys.myFriends, { seeded: true });
  soloClient.setQueryData(['debt-reminders'], { seeded: true });

  invalidateOnTransaction(soloClient, {
    transaction: {
      ...tx,
      id: 'tx-solo',
      group_id: soloGroupId,
      paid_by: [{ user_id: 'me', amount: 100, name: 'You' }],
      split_details: [
        { user_id: 'me', name: 'You', owed_amount: 100, percentage: 100, split_method: 'EQUAL' },
      ],
    },
    groupId: soloGroupId,
    groupType: 'SHARED',
    friendId: null,
    action: 'add',
  });

  assert.equal(soloClient.getQueryState(queryKeys.groups)?.isInvalidated, true);
  assert.equal(
    soloClient.getQueryState(groupDetailsQueryKeys.groupDetails(soloGroupId))?.isInvalidated,
    true
  );
  assert.equal(
    soloClient.getQueryState([...queryKeys.friendsList, 'active'])?.isInvalidated,
    false
  );
  assert.equal(soloClient.getQueryState(queryKeys.myFriends)?.isInvalidated, false);
  assert.equal(soloClient.getQueryState(['debt-reminders'])?.isInvalidated, false);
});

test('findCachedGroupFromLists resolves cached shared and friend groups for instant placeholder display', () => {
  const client = new QueryClient();
  const shared = makeGroup({ id: 'grp-1', name: 'Goa Trip', group_type: GroupType.SHARED });
  const friend = makeGroup({ id: 'frd-1', name: 'Aarav', group_type: GroupType.FRIEND });

  client.setQueryData(queryKeys.groups, {
    pages: [{ data: [shared] }],
    pageParams: [1],
  });
  client.setQueryData([...queryKeys.friendsList, 'active'], {
    pages: [{ data: [friend] }],
    pageParams: [1],
  });

  const resolvedShared = findCachedGroupFromLists(client, 'grp-1');
  const resolvedFriend = findCachedGroupFromLists(client, 'frd-1');
  const missing = findCachedGroupFromLists(client, 'missing-id');

  assert.equal(resolvedShared?.name, 'Goa Trip');
  assert.deepEqual(resolvedShared?.members, []);
  assert.equal(resolvedFriend?.group_type, GroupType.FRIEND);
  assert.equal(missing, undefined);
});

test('last-page prefetch triggers at 40% of current page and never cascades across 13 pages', () => {
  // Page 1: contentHeight=2200, viewportHeight=600 -> scrollableHeight=1600, zone=min(960,1320)=960
  assert.equal(
    calculateRemainingFeedDistance({ offsetY: 0, contentHeight: 2200, viewportHeight: 600 }),
    1600
  );
  assert.equal(
    getLastPagePrefetchThreshold({ contentHeight: 2200, viewportHeight: 600, loadedPageCount: 1 }),
    960
  );
  assert.equal(
    calculateRemainingFeedDistance({ offsetY: 0, contentHeight: 400, viewportHeight: 600 }),
    null
  );

  // Page 1 at exact 40% (offsetY=640 -> remaining=960) triggers page 2
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 640, contentHeight: 2200, viewportHeight: 600 },
      loadedPageCount: 1,
      lastRequestedFromPageCount: null,
      hasUserDragged: true,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    true
  );

  // Regression: with 13 pages loaded (contentHeight=29900), reading page 6 (offsetY=13000) MUST NOT cascade
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 13000, contentHeight: 29900, viewportHeight: 600 },
      loadedPageCount: 13,
      lastRequestedFromPageCount: null,
      hasUserDragged: true,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    false
  );

  // Reading ~40% into page 13 (avg=2300, zone=1380 -> offsetY=27920, remaining=1380) triggers page 14
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 27920, contentHeight: 29900, viewportHeight: 600 },
      loadedPageCount: 13,
      lastRequestedFromPageCount: null,
      hasUserDragged: true,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    true
  );

  // At most one auto-prefetch per loadedPageCount
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 28500, contentHeight: 29900, viewportHeight: 600 },
      loadedPageCount: 13,
      lastRequestedFromPageCount: 13,
      hasUserDragged: true,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    false
  );

  // Blocked below 40%, before drag, moving newer (up), or already in-flight
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 600, contentHeight: 2200, viewportHeight: 600 },
      loadedPageCount: 1,
      lastRequestedFromPageCount: null,
      hasUserDragged: true,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 900, contentHeight: 2200, viewportHeight: 600 },
      loadedPageCount: 1,
      lastRequestedFromPageCount: null,
      hasUserDragged: false,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 900, contentHeight: 2200, viewportHeight: 600 },
      loadedPageCount: 1,
      lastRequestedFromPageCount: null,
      hasUserDragged: true,
      isMovingOlder: false,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerFeedPrefetch({
      metrics: { offsetY: 900, contentHeight: 2200, viewportHeight: 600 },
      loadedPageCount: 1,
      lastRequestedFromPageCount: null,
      hasUserDragged: true,
      isMovingOlder: true,
      hasNextPage: true,
      isFetchingNextPage: false,
      isInFlightForScope: true,
    }),
    false
  );
});

test('createInfiniteNextPageParam preserves cursor, offset, and raw-array pagination', () => {
  const resolveNext = createInfiniteNextPageParam<TransactionItem[]>(25);

  assert.deepEqual(
    resolveNext(
      { data: [], meta: { page: 1, nextCursor: 'cur_2', hasNextPage: true, totalPages: 3 } },
      [],
      { page: 1, cursor: null }
    ),
    { cursor: 'cur_2', page: 2 }
  );
  assert.deepEqual(
    resolveNext({ data: [], meta: { page: 2, hasNextPage: true } }, [], { page: 2, cursor: null }),
    { cursor: null, page: 3 }
  );
  assert.equal(
    resolveNext({ data: [], meta: { page: 3, hasNextPage: false, totalPages: 3 } }, [], {
      page: 3,
      cursor: null,
    }),
    undefined
  );
  assert.deepEqual(
    resolveNext({ data: Array.from({ length: 25 }) as TransactionItem[] }, [], {
      page: 1,
      cursor: null,
    }),
    { cursor: null, page: 2 }
  );
  assert.equal(
    resolveNext({ data: Array.from({ length: 5 }) as TransactionItem[] }, [], {
      page: 1,
      cursor: null,
    }),
    undefined
  );
});

test('getTransactionRowPresentation reuses cached reference and separates group vs empty friendId keys', () => {
  const tx: TransactionItem = {
    id: 'tx-cache-1',
    group_id: 'grp-1',
    group_name: 'Goa Trip',
    group_type: 'SHARED',
    title: 'Lunch',
    description: '',
    category: 'Food',
    created_by: 'u1',
    amount: 300,
    currency: 'INR',
    transaction_type: 'EXPENSE',
    payment_method: 'UPI',
    date: '2026-12-10T12:00:00Z',
    paid_by: [{ user_id: 'u1', name: 'Me', amount: 300 }],
    split_details: [
      { user_id: 'u1', name: 'Me', owed_amount: 150, split_method: 'EQUAL', percentage: 50 },
      { user_id: 'u2', name: 'Aarav', owed_amount: 150, split_method: 'EQUAL', percentage: 50 },
    ],
    created_at: '2026-12-10T12:00:00Z',
    updated_at: '2026-12-10T12:00:00Z',
  };

  const day = 'Sun Dec 20 2026';
  const groupA = getTransactionRowPresentation(tx, 'u1', undefined, day);
  const groupB = getTransactionRowPresentation(tx, 'u1', undefined, day);
  const emptyFriend = getTransactionRowPresentation(tx, 'u1', '', day);

  assert.equal(groupA, groupB);
  assert.notEqual(groupA, emptyFriend);
});
