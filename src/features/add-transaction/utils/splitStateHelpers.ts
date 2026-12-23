import { FriendItem } from '@/features/friends/types';
import { GroupDetailResponse, GroupItem, GroupMember } from '@/features/groups/types';
import { GROUP_TRANSACTION_RULES, TRANSACTION_TYPE, TransactionType } from '../constants';
import {
  PaidByItem,
  PaidMethod,
  SelectedContextType,
  SelectedFriendContext,
  SplitDetailItem,
  SplitMethod,
  SplitParticipant,
} from '../types';
import {
  buildFriendContextFromGroup,
  buildSinglePayer,
  buildTwoPersonEqualSplit,
  findOtherGroupMember,
  isFriendContextType,
  resolveContextFallbackName,
} from './contextResolver';

export function buildEqualGroupSplits(
  members: GroupMember[] | undefined,
  authUserId: string,
  amount: number
): SplitDetailItem[] {
  const activeMembers = members?.filter((m) => m.is_active !== false) || [];
  if (activeMembers.length === 0) return [];
  const normalizedAuth = authUserId.toLowerCase();
  const share = amount / activeMembers.length;
  return activeMembers.map((m) => ({
    user_id: String(m.user_id),
    id: String(m.user_id),
    name: String(m.user_id).toLowerCase() === normalizedAuth ? 'You' : m.name || 'Unknown',
    owed_amount: share,
    split_method: 'EQUAL',
  }));
}

export function buildSettlementSplit(
  receiverId: string,
  receiverName: string | undefined,
  amount: number
): SplitDetailItem[] {
  return [
    {
      user_id: receiverId,
      id: receiverId,
      name: receiverName,
      owed_amount: amount,
      split_method: 'EQUAL',
    },
  ];
}

export function resolveFriendIdFromContext(
  ctx: SelectedContextType,
  friends: FriendItem[],
  groupDetailsMembers: GroupMember[] | undefined,
  authUserId: string,
  explicitFriendId: string | undefined,
  getCachedGroup: (id: string) => GroupDetailResponse | undefined
): string {
  const normalizedAuth = authUserId.toLowerCase();
  const friendGroupId =
    'friend_group_id' in ctx && ctx.friend_group_id
      ? ctx.friend_group_id
      : 'group_type' in ctx && ctx.group_type === 'FRIEND'
        ? ctx.id
        : undefined;

  let fid =
    explicitFriendId || ('friend_group_id' in ctx && ctx.friend_group_id ? String(ctx.id) : '');

  if (!fid || fid === friendGroupId || fid.toLowerCase() === normalizedAuth || fid === 'me') {
    const cached = friendGroupId ? getCachedGroup(friendGroupId) : undefined;
    const membersList = (ctx as GroupItem).members || groupDetailsMembers || cached?.members;
    const otherMember = findOtherGroupMember(membersList, authUserId);
    if (otherMember?.user_id) {
      fid = String(otherMember.user_id);
    } else if (friendGroupId) {
      const matchedFriend = friends.find((f) => f.friend_group_id === friendGroupId);
      if (matchedFriend?.id) fid = String(matchedFriend.id);
    }
  }

  return fid && fid !== friendGroupId && fid.toLowerCase() !== normalizedAuth ? fid : '';
}

export function recalculatePaidByAmounts(
  prev: PaidByItem[],
  paidMethod: PaidMethod,
  numAmount: number
): PaidByItem[] {
  if (prev.length === 0) return prev;
  if (paidMethod === 'FULL') return prev.map((p) => ({ ...p, amount: numAmount }));
  if (paidMethod === 'EQUAL') {
    const share = numAmount / prev.length;
    return prev.map((p) => ({ ...p, amount: share }));
  }
  if (paidMethod === 'PERCENTAGE') {
    return prev.map((p) => ({ ...p, amount: numAmount * ((p.percentage || 0) / 100) }));
  }
  return prev;
}

export function recalculateSplitAmounts(
  prev: SplitDetailItem[],
  splitMethod: SplitMethod,
  numAmount: number
): SplitDetailItem[] {
  if (prev.length === 0) return prev;
  if (splitMethod === 'EQUAL') {
    const share = numAmount / prev.length;
    return prev.map((s) => ({ ...s, owed_amount: share }));
  }
  if (splitMethod === 'PERCENTAGE') {
    return prev.map((s) => ({ ...s, owed_amount: numAmount * ((s.percentage || 0) / 100) }));
  }
  return prev;
}

interface BuildContextSelectionInput {
  ctx: SelectedContextType;
  friends: FriendItem[];
  getCachedGroup: (id: string) => GroupDetailResponse | undefined;
  myId: string;
  userName?: string | null;
  amountStr: string;
  initialAmount?: string;
  initialTxnType?: string;
  isCredit: boolean;
}

export function resolveRouteSyncDefaultTransactionType({
  groupId,
  initialTxnType,
  selectedContextGroupType,
  hasSelectedContext,
  isOcrCredit,
}: {
  groupId?: string;
  initialTxnType?: string;
  selectedContextGroupType?: string;
  hasSelectedContext: boolean;
  isOcrCredit: boolean;
}): string {
  if (groupId && initialTxnType) {
    return initialTxnType;
  }
  if (selectedContextGroupType === 'FRIEND' || (!selectedContextGroupType && hasSelectedContext)) {
    return 'SETTLEMENT';
  }
  if (initialTxnType) {
    return initialTxnType;
  }
  if (isOcrCredit) {
    return 'INCOME';
  }
  return 'EXPENSE';
}

export function buildContextSelectionState({
  ctx,
  friends,
  getCachedGroup,
  myId,
  userName,
  amountStr,
  initialAmount,
  initialTxnType,
  isCredit,
}: BuildContextSelectionInput): {
  context: SelectedContextType;
  transactionType: TransactionType;
  paidBy: PaidByItem[];
  splitDetails: SplitDetailItem[];
} {
  const authUserId = myId.toLowerCase();
  const numAmount = parseFloat(amountStr || initialAmount || '0') || 0;
  const isFriend = isFriendContextType(ctx);

  let targetTxnType: TransactionType = 'EXPENSE';
  if (isFriend) {
    targetTxnType = 'SETTLEMENT';
  } else if (isCredit) {
    targetTxnType = 'INCOME';
  } else if (initialTxnType) {
    targetTxnType = initialTxnType as TransactionType;
  }

  // Case 1: SelectedFriendContext
  if ('friend_group_id' in ctx && ctx.friend_group_id) {
    const friendCtx = ctx as SelectedFriendContext;
    const friendGroupId = friendCtx.friend_group_id as string;
    let resolvedFriendId = String(friendCtx.id);
    if (
      !resolvedFriendId ||
      resolvedFriendId === friendGroupId ||
      resolvedFriendId.toLowerCase() === authUserId
    ) {
      const matchedFriend = friends.find((f) => f.friend_group_id === friendGroupId);
      if (matchedFriend?.id) {
        resolvedFriendId = String(matchedFriend.id);
      } else {
        const cached = getCachedGroup(friendGroupId);
        const other = findOtherGroupMember(cached?.members, authUserId);
        if (other?.user_id) resolvedFriendId = String(other.user_id);
      }
    }

    const hasValidFriendId = Boolean(
      resolvedFriendId &&
      resolvedFriendId !== friendCtx.friend_group_id &&
      resolvedFriendId.toLowerCase() !== authUserId
    );

    return buildFriendSelectionResult({
      context: {
        id: String(hasValidFriendId ? resolvedFriendId : friendCtx.friend_group_id || ''),
        name: friendCtx.name,
        phone: friendCtx.phone || '',
        avatar: friendCtx.avatar,
        friend_group_id: friendCtx.friend_group_id || '',
        group_type: 'FRIEND',
      },
      friendName: friendCtx.name,
      resolvedFriendId,
      hasValidFriendId,
      targetTxnType,
      isCredit,
      myId,
      userName,
      numAmount,
    });
  }

  // Case 2: GroupItem with group_type === 'FRIEND'
  if ('group_type' in ctx && ctx.group_type === 'FRIEND') {
    const groupCtx = ctx as GroupItem;
    const cached = getCachedGroup(groupCtx.id);
    const normalizedFriendCtx = buildFriendContextFromGroup(
      cached || groupCtx,
      friends,
      authUserId
    );
    const resolvedFriendId = normalizedFriendCtx.id;
    const hasValidFriendId = Boolean(
      resolvedFriendId &&
      resolvedFriendId !== groupCtx.id &&
      resolvedFriendId.toLowerCase() !== authUserId
    );

    return buildFriendSelectionResult({
      context: {
        ...normalizedFriendCtx,
        id: hasValidFriendId ? resolvedFriendId : groupCtx.id,
      },
      friendName: normalizedFriendCtx.name,
      resolvedFriendId,
      hasValidFriendId,
      targetTxnType,
      isCredit,
      myId,
      userName,
      numAmount,
    });
  }

  // Case 3: Shared Group
  const cached = getCachedGroup(ctx.id);
  const sharedTargetType: TransactionType = isCredit
    ? 'INCOME'
    : initialTxnType && initialTxnType !== 'SETTLEMENT'
      ? (initialTxnType as TransactionType)
      : 'EXPENSE';

  return {
    context: ctx,
    transactionType: sharedTargetType,
    paidBy: buildSinglePayer(myId, numAmount),
    splitDetails: buildEqualGroupSplits(cached?.members, myId, numAmount),
  };
}

function buildFriendSelectionResult(params: {
  context: SelectedFriendContext;
  friendName: string;
  resolvedFriendId: string;
  hasValidFriendId: boolean;
  targetTxnType: TransactionType;
  isCredit: boolean;
  myId: string;
  userName?: string | null;
  numAmount: number;
}) {
  const {
    context,
    friendName,
    resolvedFriendId,
    hasValidFriendId,
    targetTxnType,
    isCredit,
    myId,
    userName,
    numAmount,
  } = params;

  const payerUserId = isCredit && hasValidFriendId ? resolvedFriendId : myId;
  const receiverUserId = isCredit ? myId : hasValidFriendId ? resolvedFriendId : myId;

  let splitDetails: SplitDetailItem[] = [];
  if (hasValidFriendId) {
    splitDetails =
      targetTxnType === 'SETTLEMENT'
        ? buildSettlementSplit(receiverUserId, isCredit ? userName || 'You' : friendName, numAmount)
        : buildTwoPersonEqualSplit(
            myId,
            userName || 'You',
            resolvedFriendId,
            friendName || 'Friend',
            numAmount
          );
  }

  return {
    context,
    transactionType: targetTxnType,
    paidBy: buildSinglePayer(payerUserId, numAmount),
    splitDetails,
  };
}

export function resolveAvailableTransactionTypes(
  groupType: string,
  selectedContext: SelectedContextType | null,
  groupDetailsTotalMembers: number | undefined,
  groupDetailsMembersLen: number,
  participantsCount: number,
  preservedTransactionType?: string
) {
  const allowedTypes = GROUP_TRANSACTION_RULES[groupType] || GROUP_TRANSACTION_RULES['SHARED'];
  let types = allowedTypes
    .map((type) => TRANSACTION_TYPE.find((t) => t.value === type))
    .filter((t): t is (typeof TRANSACTION_TYPE)[number] => !!t);

  const isFriend =
    groupType === 'FRIEND' || (selectedContext && !('group_type' in selectedContext));
  const ctxMembers = (selectedContext as GroupItem)?.total_members;
  const resolvedMemberCount =
    typeof ctxMembers === 'number' && ctxMembers > 0
      ? ctxMembers
      : typeof groupDetailsTotalMembers === 'number' && groupDetailsTotalMembers > 0
        ? groupDetailsTotalMembers
        : groupDetailsMembersLen > 0
          ? groupDetailsMembersLen
          : (selectedContext as GroupItem)?.members &&
              (selectedContext as GroupItem).members!.length > 0
            ? (selectedContext as GroupItem).members!.length
            : participantsCount > 0
              ? participantsCount
              : undefined;

  if ((!isFriend && resolvedMemberCount === 1) || !selectedContext) {
    types = types.filter((t) => t.value !== 'SETTLEMENT');
  }

  // When editing an existing transaction, keep its saved type selectable even if
  // historical group rules or membership counts changed since creation.
  if (preservedTransactionType) {
    const normalizedPreserved = preservedTransactionType.trim().toUpperCase();
    const preservedOption = TRANSACTION_TYPE.find((t) => t.value === normalizedPreserved);
    if (preservedOption && !types.some((t) => t.value === preservedOption.value)) {
      types = [preservedOption, ...types];
    }
  }

  return types;
}

export function resolvePayerDisplayName(
  paidBy: PaidByItem[],
  participants: SplitParticipant[],
  currentUserId: string,
  selectedContext: SelectedContextType | null,
  groupDetails: GroupDetailResponse | undefined
): string {
  if (paidBy.length === 0) return 'you';
  if (paidBy.length > 1) return `${paidBy.length} people`;

  const payer = paidBy[0];
  const pId = String(payer.user_id || payer.id || '');
  if (pId && pId === currentUserId) return 'you';

  const found = participants.find((p) => String(p.id || p.user_id) === pId);
  return (
    found?.name ||
    payer.name ||
    resolveContextFallbackName(selectedContext, groupDetails, currentUserId) ||
    'you'
  );
}

export function resolveSplitDisplayLabel(
  transactionType: string,
  splitDetails: SplitDetailItem[],
  paidBy: PaidByItem[],
  participants: SplitParticipant[],
  currentUserId: string,
  splitMethod: SplitMethod,
  selectedContext: SelectedContextType | null,
  groupDetails: GroupDetailResponse | undefined
): string {
  const resolveSingleName = (split: SplitDetailItem) => {
    const sId = String(split.user_id || split.id || '');
    if (sId && sId === currentUserId) return 'you';
    const found = participants.find((p) => String(p.id || p.user_id) === sId);
    return (
      found?.name ||
      split.name ||
      resolveContextFallbackName(selectedContext, groupDetails, currentUserId) ||
      'you'
    );
  };

  if (transactionType === 'SETTLEMENT') {
    if (splitDetails.length === 1) return resolveSingleName(splitDetails[0]);
    const currentPayerId = paidBy[0]?.user_id ? String(paidBy[0].user_id) : currentUserId;
    const other = participants.find((p) => String(p.id || p.user_id) !== currentPayerId);
    return other?.name || 'you';
  }

  if (splitDetails.length === 0) return 'equally';
  if (splitDetails.length === 1) return resolveSingleName(splitDetails[0]);
  return splitMethod === 'EQUAL' ? 'equally' : splitMethod === 'EXACT' ? 'exactly' : 'by %';
}
