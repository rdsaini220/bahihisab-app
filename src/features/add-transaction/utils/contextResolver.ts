import { formatISO } from 'date-fns';
import { enrichFriendItem } from '@/features/friends/utils/friendHelper';
import { FriendItem } from '@/features/friends/types';
import { GroupDetailResponse, GroupItem, GroupMember, MyGroupItem } from '@/features/groups/types';
import { ScannedData } from '@/features/ocr/store/useOcrStore';
import { parseFlexibleDate } from '@/utils/contactHelper';
import {
  PaidByItem,
  SelectedContextType,
  SelectedFriendContext,
  SplitDetailItem,
  SplitParticipant,
} from '../types';

/**
 * Resolves avatar URL string whether stored as raw string or `{ url: string }`.
 */
export function extractAvatarUrl(
  avatar: string | { url?: string | null } | null | undefined
): string | undefined {
  if (!avatar) return undefined;
  if (typeof avatar === 'string') return avatar;
  return avatar.url || undefined;
}

/**
 * Finds the counterparty member inside a 1-to-1 friend group.
 */
export function findOtherGroupMember(
  members: GroupMember[] | undefined,
  authUserId: string
): GroupMember | undefined {
  const normalizedAuth = authUserId.toLowerCase();
  return members?.find((m) => {
    const memberId = String(m.user_id).toLowerCase();
    return memberId !== normalizedAuth && memberId !== 'me';
  });
}

/**
 * Normalizes a `GroupItem` / `GroupDetailResponse` with `group_type === 'FRIEND'`
 * into a clean `SelectedFriendContext` without duplicating friend-resolution logic.
 */
export function buildFriendContextFromGroup(
  group: GroupItem | GroupDetailResponse | MyGroupItem,
  friends: FriendItem[],
  authUserId: string,
  explicitFriendId?: string
): SelectedFriendContext {
  const normalizedAuth = authUserId.toLowerCase();
  const enriched = enrichFriendItem(group as GroupItem, normalizedAuth);
  const otherMember = findOtherGroupMember(group.members, normalizedAuth);
  const matchedFriend = friends.find(
    (f) =>
      f.friend_group_id === group.id ||
      (otherMember?.user_id &&
        String(f.id).toLowerCase() === String(otherMember.user_id).toLowerCase())
  );

  const resolvedFriendId =
    explicitFriendId || otherMember?.user_id || enriched.friendId || matchedFriend?.id || '';

  return {
    id: String(resolvedFriendId),
    name: otherMember?.name || enriched.name || matchedFriend?.name || group.name,
    phone: enriched.friend_phone || otherMember?.phone_number || matchedFriend?.phone || '',
    avatar:
      extractAvatarUrl(enriched.avatar) ||
      extractAvatarUrl(otherMember?.avatar) ||
      extractAvatarUrl(matchedFriend?.avatar),
    friend_group_id: group.id,
    group_type: 'FRIEND',
  };
}

/**
 * Checks if a selected context represents a 1-to-1 friend ledger instead of a shared group.
 */
export function isFriendContextType(context: SelectedContextType | null | undefined): boolean {
  if (!context) return false;
  return Boolean(
    ('friend_group_id' in context && Boolean(context.friend_group_id)) ||
    !('group_type' in context) ||
    context.group_type === 'FRIEND'
  );
}

/**
 * Builds the default UI display metadata (`name`, `avatar`, `phone`) for `TransactionContextCard`.
 */
export function resolveContextDisplay(
  selectedContext: SelectedContextType | null,
  groupDetails: GroupDetailResponse | undefined,
  currentUserId: string,
  friends: FriendItem[]
): { name: string; avatar?: string; phone?: string } {
  if (!selectedContext) return { name: '', avatar: undefined, phone: undefined };

  if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
    const friendCtx = selectedContext as SelectedFriendContext;
    const friendName =
      'display_title' in friendCtx && friendCtx.display_title
        ? friendCtx.display_title
        : friendCtx.name;

    const matchedFriend = friends.find(
      (f) =>
        String(f.id) === String(friendCtx.id) ||
        (f.friend_group_id && f.friend_group_id === friendCtx.friend_group_id)
    );

    return {
      name: friendName,
      avatar: friendCtx.avatar || undefined,
      phone: friendCtx.phone || matchedFriend?.phone || undefined,
    };
  }

  if ('group_type' in selectedContext && selectedContext.group_type === 'FRIEND') {
    const groupItem = (groupDetails || selectedContext) as GroupItem;
    const enriched = enrichFriendItem(groupItem, currentUserId);
    const otherMember = findOtherGroupMember(groupItem.members, currentUserId);
    const matchedFriend = friends.find(
      (f) =>
        f.friend_group_id === selectedContext.id ||
        (enriched.friendId && String(f.id) === String(enriched.friendId))
    );

    return {
      name: enriched.name,
      avatar: extractAvatarUrl(enriched.avatar) || extractAvatarUrl(otherMember?.avatar),
      phone:
        enriched.friend_phone || otherMember?.phone_number || matchedFriend?.phone || undefined,
    };
  }

  if ('group_type' in selectedContext) {
    return {
      name: selectedContext.name,
      avatar: extractAvatarUrl(selectedContext.avatar),
      phone: undefined,
    };
  }

  const fallbackCtx = selectedContext as SelectedFriendContext;
  return {
    name: fallbackCtx.name || '',
    avatar: fallbackCtx.avatar || undefined,
    phone: fallbackCtx.phone || undefined,
  };
}

/**
 * Resolves a human-readable single member name for `payerName` / `splitLabel`.
 */
export function resolveContextFallbackName(
  selectedContext: SelectedContextType | null,
  groupDetails: GroupDetailResponse | undefined,
  currentUserId: string
): string | null {
  if (!selectedContext) return null;

  if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
    return 'display_title' in selectedContext && selectedContext.display_title
      ? selectedContext.display_title
      : selectedContext.name;
  }

  if ('group_type' in selectedContext && selectedContext.group_type === 'FRIEND') {
    const enriched = enrichFriendItem(
      (groupDetails || selectedContext) as GroupItem,
      currentUserId
    );
    if (enriched.name) return enriched.name;
  } else if (!('group_type' in selectedContext) && selectedContext.name) {
    return selectedContext.name;
  }

  return null;
}

/**
 * Resolves participant list (`id`, `user_id`, `name`, `avatar`) for `SplitDetailsSheet` & save logic.
 */
export function buildParticipantsList(
  selectedContext: SelectedContextType | null,
  groupDetails: GroupDetailResponse | undefined,
  currentUserId: string,
  friends: FriendItem[],
  getCachedGroup: (groupId: string) => GroupDetailResponse | undefined
): SplitParticipant[] {
  if (!selectedContext) return [];
  const normalizedAuth = currentUserId.toLowerCase();

  if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
    let friendUserId = String(selectedContext.id);
    const friendGroupId = String(selectedContext.friend_group_id);

    if (
      !friendUserId ||
      friendUserId === friendGroupId ||
      friendUserId.toLowerCase() === normalizedAuth ||
      friendUserId === 'me'
    ) {
      const membersList =
        groupDetails?.members ||
        ('members' in selectedContext
          ? (selectedContext as unknown as GroupItem).members
          : undefined);
      const otherMember = findOtherGroupMember(membersList, normalizedAuth);

      if (otherMember?.user_id) {
        friendUserId = String(otherMember.user_id);
      } else {
        const matchedFriend = friends.find((f) => f.friend_group_id === friendGroupId);
        if (matchedFriend?.id) {
          friendUserId = String(matchedFriend.id);
        } else {
          const cached = getCachedGroup(friendGroupId);
          const cachedOther = findOtherGroupMember(cached?.members, normalizedAuth);
          if (cachedOther?.user_id) friendUserId = String(cachedOther.user_id);
        }
      }
    }

    const isValidFriendId = Boolean(
      friendUserId &&
      friendUserId !== friendGroupId &&
      friendUserId.toLowerCase() !== normalizedAuth &&
      friendUserId !== 'me'
    );

    const friendName =
      'display_title' in selectedContext && selectedContext.display_title
        ? selectedContext.display_title
        : selectedContext.name;

    if (isValidFriendId) {
      return [
        { id: currentUserId, user_id: currentUserId, name: 'You', avatar: null },
        {
          id: friendUserId,
          user_id: friendUserId,
          name: friendName || 'Friend',
          avatar: selectedContext.avatar,
        },
      ];
    }
    return [{ id: currentUserId, user_id: currentUserId, name: 'You', avatar: null }];
  }

  if ('group_type' in selectedContext) {
    if (selectedContext.group_type === 'FRIEND') {
      const membersList = groupDetails?.members || (selectedContext as GroupItem).members;
      const otherMember = findOtherGroupMember(membersList, normalizedAuth);
      const enriched = enrichFriendItem(
        (groupDetails || selectedContext) as GroupItem,
        normalizedAuth
      );
      const matchedFriend = friends.find(
        (f) =>
          f.friend_group_id === (selectedContext as GroupItem).id ||
          (otherMember?.user_id &&
            String(f.id).toLowerCase() === String(otherMember.user_id).toLowerCase())
      );

      const friendName =
        otherMember?.name ||
        enriched.name ||
        matchedFriend?.name ||
        selectedContext.name ||
        'Friend';
      const friendAvatar =
        otherMember?.avatar || enriched.avatar || matchedFriend?.avatar || selectedContext.avatar;

      let friendUserId = String(
        otherMember?.user_id ||
          enriched.friendId ||
          matchedFriend?.id ||
          (selectedContext.id !== (selectedContext as GroupItem).id ? selectedContext.id : '')
      );

      if (
        !friendUserId ||
        friendUserId === (selectedContext as GroupItem).id ||
        friendUserId.toLowerCase() === normalizedAuth
      ) {
        const cached = getCachedGroup((selectedContext as GroupItem).id);
        const cachedOther = findOtherGroupMember(cached?.members, normalizedAuth);
        if (cachedOther?.user_id) friendUserId = String(cachedOther.user_id);
      }

      if (
        friendUserId &&
        friendUserId !== (selectedContext as GroupItem).id &&
        friendUserId.toLowerCase() !== normalizedAuth
      ) {
        return [
          { id: currentUserId, user_id: currentUserId, name: 'You' },
          { id: friendUserId, user_id: friendUserId, name: friendName, avatar: friendAvatar },
        ];
      }
      return [{ id: currentUserId, user_id: currentUserId, name: 'You' }];
    }

    const cached = getCachedGroup(selectedContext.id);
    const membersSource =
      groupDetails?.members || (selectedContext as GroupItem).members || cached?.members;
    if (membersSource && membersSource.length > 0) {
      return membersSource.map((m: GroupMember) => ({
        id: String(m.user_id),
        user_id: String(m.user_id),
        name: String(m.user_id).toLowerCase() === normalizedAuth ? 'You' : m.name || 'Unknown',
        avatar: m.avatar,
      }));
    }

    return [{ id: currentUserId, user_id: currentUserId, name: 'You' }];
  }

  const friendName =
    'display_title' in selectedContext && selectedContext.display_title
      ? selectedContext.display_title
      : selectedContext.name;
  const fId = String(selectedContext.id);
  if (fId && fId.toLowerCase() !== normalizedAuth) {
    return [
      { id: currentUserId, user_id: currentUserId, name: 'You', avatar: null },
      {
        id: fId,
        user_id: fId,
        name: friendName || 'Friend',
        avatar: selectedContext.avatar,
      },
    ];
  }
  return [{ id: currentUserId, user_id: currentUserId, name: 'You', avatar: null }];
}

/**
 * Formats OCR date strings into ISO-8601 preserving current time-of-day if midnight.
 */
export function parseOcrDateToIso(rawDate: string | null | undefined): string | null {
  if (!rawDate) return null;
  const parsed = parseFlexibleDate(rawDate);
  if (!parsed) return null;

  const now = new Date();
  if (parsed.getHours() === 0 && parsed.getMinutes() === 0) {
    parsed.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
  }
  return formatISO(parsed);
}

/**
 * Builds the pipe-delimited OCR metadata summary inserted into transaction Notes.
 */
export function buildOcrNotesSummary(scannedData: ScannedData): string {
  const details: string[] = [];
  if (scannedData.merchantName) details.push(`Name: ${scannedData.merchantName}`);
  if (scannedData.amount) details.push(`Amount: ₹${scannedData.amount}`);
  if (scannedData.date) details.push(`Date: ${scannedData.date}`);
  if (scannedData.appSource && scannedData.appSource !== 'Unknown') {
    details.push(`App: ${scannedData.appSource}`);
  }
  if (scannedData.upiRef) details.push(`UPI Ref: ${scannedData.upiRef}`);
  if (scannedData.type && scannedData.type !== 'UNKNOWN') {
    details.push(`Type: ${scannedData.type}`);
  }
  if (scannedData.notes) details.push(`Notes: ${scannedData.notes}`);
  return details.join(' | ');
}

/**
 * Builds an equal 50/50 split array for two participants (used in Friend EXPENSE entries).
 */
export function buildTwoPersonEqualSplit(
  firstId: string,
  firstName: string,
  secondId: string,
  secondName: string,
  amount: number
): SplitDetailItem[] {
  const half = amount / 2;
  return [
    {
      user_id: firstId,
      id: firstId,
      name: firstName,
      owed_amount: half,
      split_method: 'EQUAL',
    },
    {
      user_id: secondId,
      id: secondId,
      name: secondName,
      owed_amount: half,
      split_method: 'EQUAL',
    },
  ];
}

export function buildSinglePayer(payerId: string, amount: number): PaidByItem[] {
  return [{ user_id: payerId, id: payerId, amount }];
}
