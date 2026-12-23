import { GroupItem, GroupType } from '@/features/groups/types';
import { useAuthStore } from '@/core/store/auth.store';
import { getContactDisplayName } from '@/utils/contactHelper';

/**
 * Enriches raw friend group items with formatted display names, avatars, phone numbers, and net status.
 *
 * Logic flow:
 * 1. Finds the other member in the group (excluding the current user).
 * 2. Uses the other member's display name, avatar, and phone number, falling back to the group level fields.
 * 3. If members array is missing and name is in "UserA & UserB" format, extracts the friend's name.
 * 4. Normalizes balance and overall net status, defaulting status values if undefined.
 *
 * @param item - The raw GroupItem fetched from the API
 * @param currentUserId - The ID of the currently logged-in user to exclude
 * @returns The enriched GroupItem matching GroupCard expectations along with a target friendId
 */
export const enrichFriendItem = (item: GroupItem, currentUserId?: string): GroupItem & { friendId: string } => {
  const authUserId = useAuthStore.getState().user?.id ? String(useAuthStore.getState().user?.id).toLowerCase() : '';
  const myId = currentUserId && currentUserId !== 'me' ? String(currentUserId).toLowerCase() : authUserId;
  const otherMember = item.members?.find((m) =>
    myId ? String(m.user_id).toLowerCase() !== myId : true
  );
  const displayPhone = item.friend_phone || otherMember?.phone_number || item.display_subtitle;
  const rawTitle = item.display_title || otherMember?.name || item.name;
  const displayName = getContactDisplayName(displayPhone, rawTitle);
  const displayAvatar = otherMember?.avatar || item.avatar;

  const balance = item.overall_net_balance !== undefined && item.overall_net_balance !== null
    ? item.overall_net_balance
    : (item.my_net_balance || 0);

  let overall_net_status = item.overall_net_status?.toUpperCase();
  if (!overall_net_status) {
    if (balance > 0) overall_net_status = 'YOU_GET';
    else if (balance < 0) overall_net_status = 'YOU_PAY';
    else overall_net_status = 'SETTLED';
  }

  return {
    ...item,
    name: displayName,
    display_title: displayName,
    display_subtitle: displayPhone,
    avatar: displayAvatar,
    friend_phone: displayPhone,
    group_type: GroupType.FRIEND,
    my_net_balance: balance,
    total_group_spend: Math.abs(balance),
    overall_net_status,
    friendId: otherMember?.user_id ? String(otherMember.user_id) : '',
  };
};
