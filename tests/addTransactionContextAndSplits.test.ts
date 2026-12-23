import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContextSelectionState,
  recalculatePaidByAmounts,
  recalculateSplitAmounts,
  resolveAvailableTransactionTypes,
  resolveRouteSyncDefaultTransactionType,
} from '@/features/add-transaction/utils/splitStateHelpers';
import {
  buildFriendContextFromGroup,
  isFriendContextType,
} from '@/features/add-transaction/utils/contextResolver';
import { GroupItem, GroupType, GroupDetailResponse } from '@/features/groups/types';
import { FriendItem } from '@/features/friends/types';

const MY_ID = 'user-me';
const FRIEND_ID = 'user-dk';
const FRIEND_GROUP_ID = 'group-friend-dk';

const FRIENDS: FriendItem[] = [
  {
    id: FRIEND_ID,
    name: 'Mr_Dk',
    phone: '+917737745645',
    avatar: null,
    friend_group_id: FRIEND_GROUP_ID,
  },
];

const SHARED_MULTI_GROUP: GroupItem = {
  id: 'group-goa',
  name: 'Goa Trip',
  description: '',
  avatar: null,
  group_type: GroupType.SHARED,
  currency: 'INR',
  organization_id: null,
  total_group_spend: 0,
  total_members: 3,
  my_net_balance: 0,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

const SHARED_SOLO_GROUP: GroupItem = {
  ...SHARED_MULTI_GROUP,
  id: 'group-solo',
  name: 'My Investment',
  total_members: 1,
};

const CACHED_GOA_GROUP: GroupDetailResponse = {
  ...SHARED_MULTI_GROUP,
  members: [
    {
      user_id: MY_ID,
      role: 'ADMIN',
      joined_at: null,
      name: 'Radhe',
      avatar: null,
      phone_number: null,
    },
    {
      user_id: FRIEND_ID,
      role: 'MEMBER',
      joined_at: null,
      name: 'Mr_Dk',
      avatar: null,
      phone_number: null,
    },
    {
      user_id: 'user-3',
      role: 'MEMBER',
      joined_at: null,
      name: 'Aarav',
      avatar: null,
      phone_number: null,
    },
  ],
};

test('selecting a Friend context ALWAYS prioritizes SETTLEMENT (even with pre-filled amount, QuickSplit EXPENSE, or OCR CREDIT/DEBIT)', () => {
  // 1. OCR Credit ("Received from G Pay ...") + Friend selected
  const ocrCreditResult = buildContextSelectionState({
    ctx: {
      id: FRIEND_ID,
      name: 'Mr_Dk',
      phone: '+917737745645',
      friend_group_id: FRIEND_GROUP_ID,
      group_type: 'FRIEND',
    },
    friends: FRIENDS,
    getCachedGroup: () => undefined,
    myId: MY_ID,
    userName: 'Radhe',
    amountStr: '2000',
    initialTxnType: 'EXPENSE',
    isCredit: true,
  });

  assert.equal(ocrCreditResult.transactionType, 'SETTLEMENT');
  assert.deepEqual(ocrCreditResult.paidBy, [{ user_id: FRIEND_ID, id: FRIEND_ID, amount: 2000 }]);
  assert.equal(ocrCreditResult.splitDetails[0]?.user_id, MY_ID);
  assert.equal(ocrCreditResult.splitDetails[0]?.owed_amount, 2000);

  // 2. GroupItem(group_type: FRIEND) + amount already typed + initialTxnType EXPENSE
  const friendGroupDebitResult = buildContextSelectionState({
    ctx: {
      ...SHARED_MULTI_GROUP,
      id: FRIEND_GROUP_ID,
      name: 'Mr_Dk',
      group_type: GroupType.FRIEND,
      total_members: 2,
      members: [
        {
          user_id: MY_ID,
          role: 'ADMIN',
          joined_at: null,
          name: 'Radhe',
          avatar: null,
          phone_number: null,
        },
        {
          user_id: FRIEND_ID,
          role: 'MEMBER',
          joined_at: null,
          name: 'Mr_Dk',
          avatar: null,
          phone_number: null,
        },
      ],
    },
    friends: FRIENDS,
    getCachedGroup: () => undefined,
    myId: MY_ID,
    userName: 'Radhe',
    amountStr: '500',
    initialTxnType: 'EXPENSE',
    isCredit: false,
  });

  assert.equal(friendGroupDebitResult.transactionType, 'SETTLEMENT');
  assert.deepEqual(friendGroupDebitResult.paidBy, [{ user_id: MY_ID, id: MY_ID, amount: 500 }]);
  assert.equal(friendGroupDebitResult.splitDetails[0]?.user_id, FRIEND_ID);
  assert.equal(friendGroupDebitResult.splitDetails[0]?.owed_amount, 500);
});

test('selecting a SHARED group respects CREDIT -> INCOME, initialTxnType, and never carries stale SETTLEMENT', () => {
  const creditShared = buildContextSelectionState({
    ctx: SHARED_MULTI_GROUP,
    friends: FRIENDS,
    getCachedGroup: (id) => (id === 'group-goa' ? CACHED_GOA_GROUP : undefined),
    myId: MY_ID,
    amountStr: '3000',
    initialTxnType: 'EXPENSE',
    isCredit: true,
  });
  assert.equal(creditShared.transactionType, 'INCOME');
  assert.equal(creditShared.splitDetails.length, 3);

  const investmentShared = buildContextSelectionState({
    ctx: SHARED_SOLO_GROUP,
    friends: FRIENDS,
    getCachedGroup: () => undefined,
    myId: MY_ID,
    amountStr: '5000',
    initialTxnType: 'INVESTMENT',
    isCredit: false,
  });
  assert.equal(investmentShared.transactionType, 'INVESTMENT');

  const clearedSettlementShared = buildContextSelectionState({
    ctx: SHARED_SOLO_GROUP,
    friends: FRIENDS,
    getCachedGroup: () => undefined,
    myId: MY_ID,
    amountStr: '500',
    initialTxnType: 'SETTLEMENT',
    isCredit: false,
  });
  assert.equal(clearedSettlementShared.transactionType, 'EXPENSE');
});

test('resolveAvailableTransactionTypes hides SETTLEMENT on Personal/Solo and shows it first on FRIEND', () => {
  // No context selected (Personal Expense) -> 3 types, no SETTLEMENT
  const personalTypes = resolveAvailableTransactionTypes('SHARED', null, undefined, 0, 0).map(
    (t) => t.value
  );
  assert.deepEqual(personalTypes, ['EXPENSE', 'INCOME', 'INVESTMENT']);

  // Solo shared group -> no SETTLEMENT
  const soloTypes = resolveAvailableTransactionTypes('SHARED', SHARED_SOLO_GROUP, 1, 1, 1).map(
    (t) => t.value
  );
  assert.deepEqual(soloTypes, ['EXPENSE', 'INCOME', 'INVESTMENT']);

  // Multi-member shared group -> all 4 types
  const multiTypes = resolveAvailableTransactionTypes('SHARED', SHARED_MULTI_GROUP, 3, 3, 3).map(
    (t) => t.value
  );
  assert.deepEqual(multiTypes, ['EXPENSE', 'INCOME', 'INVESTMENT', 'SETTLEMENT']);

  // Friend context -> SETTLEMENT is strictly first
  const friendTypes = resolveAvailableTransactionTypes(
    'FRIEND',
    {
      id: FRIEND_ID,
      name: 'Mr_Dk',
      phone: '+917737745645',
      friend_group_id: FRIEND_GROUP_ID,
      group_type: 'FRIEND',
    },
    2,
    2,
    2
  ).map((t) => t.value);
  assert.deepEqual(friendTypes, ['SETTLEMENT', 'EXPENSE']);

  // Edit mode preservation: historical SETTLEMENT in a 1-member shared group stays selectable
  const preservedSettlement = resolveAvailableTransactionTypes(
    'SHARED',
    SHARED_SOLO_GROUP,
    1,
    1,
    1,
    'SETTLEMENT'
  ).map((t) => t.value);
  assert.equal(preservedSettlement.includes('SETTLEMENT'), true);

  // Edit mode preservation: historical INCOME in a FRIEND group stays selectable
  const preservedFriendIncome = resolveAvailableTransactionTypes(
    'FRIEND',
    {
      id: FRIEND_ID,
      name: 'Mr_Dk',
      phone: '+917737745645',
      friend_group_id: FRIEND_GROUP_ID,
      group_type: 'FRIEND',
    },
    2,
    2,
    2,
    'income'
  ).map((t) => t.value);
  assert.equal(preservedFriendIncome.includes('INCOME'), true);
});

test('buildFriendContextFromGroup & isFriendContextType resolve friend group context accurately', () => {
  const ctx = buildFriendContextFromGroup(
    {
      ...SHARED_MULTI_GROUP,
      id: FRIEND_GROUP_ID,
      name: 'Radhe & Mr_Dk',
      group_type: GroupType.FRIEND,
      members: [
        {
          user_id: MY_ID,
          role: 'ADMIN',
          joined_at: null,
          name: 'Radhe',
          avatar: null,
          phone_number: null,
        },
        {
          user_id: FRIEND_ID,
          role: 'MEMBER',
          joined_at: null,
          name: 'Mr_Dk',
          avatar: null,
          phone_number: '+917737745645',
        },
      ],
    },
    FRIENDS,
    MY_ID
  );

  assert.equal(ctx.id, FRIEND_ID);
  assert.equal(ctx.friend_group_id, FRIEND_GROUP_ID);
  assert.equal(ctx.group_type, 'FRIEND');
  assert.equal(isFriendContextType(ctx), true);
  assert.equal(isFriendContextType(SHARED_MULTI_GROUP), false);
  assert.equal(isFriendContextType(null), false);
});

test('recalculatePaidByAmounts & recalculateSplitAmounts keep FULL/EQUAL/PERCENTAGE totals synced', () => {
  assert.deepEqual(recalculatePaidByAmounts([{ user_id: 'u1', amount: 100 }], 'FULL', 750), [
    { user_id: 'u1', amount: 750 },
  ]);
  assert.deepEqual(
    recalculateSplitAmounts(
      [
        { user_id: 'u1', owed_amount: 50, percentage: 25, split_method: 'PERCENTAGE' },
        { user_id: 'u2', owed_amount: 50, percentage: 75, split_method: 'PERCENTAGE' },
      ],
      'PERCENTAGE',
      1000
    ).map((s) => s.owed_amount),
    [250, 750]
  );
  assert.deepEqual(
    recalculateSplitAmounts(
      [
        { user_id: 'u1', owed_amount: 0, split_method: 'EQUAL' },
        { user_id: 'u2', owed_amount: 0, split_method: 'EQUAL' },
      ],
      'EQUAL',
      500
    ).map((s) => s.owed_amount),
    [250, 250]
  );
});

test('resolveRouteSyncDefaultTransactionType preserves Friend +Add EXPENSE while defaulting unlabeled Friend context to SETTLEMENT', () => {
  assert.equal(
    resolveRouteSyncDefaultTransactionType({
      groupId: FRIEND_GROUP_ID,
      initialTxnType: 'EXPENSE',
      selectedContextGroupType: 'FRIEND',
      hasSelectedContext: true,
      isOcrCredit: false,
    }),
    'EXPENSE'
  );
  assert.equal(
    resolveRouteSyncDefaultTransactionType({
      groupId: FRIEND_GROUP_ID,
      selectedContextGroupType: 'FRIEND',
      hasSelectedContext: true,
      isOcrCredit: false,
    }),
    'SETTLEMENT'
  );
  assert.equal(
    resolveRouteSyncDefaultTransactionType({
      initialTxnType: 'EXPENSE',
      selectedContextGroupType: 'FRIEND',
      hasSelectedContext: true,
      isOcrCredit: false,
    }),
    'SETTLEMENT'
  );
});
