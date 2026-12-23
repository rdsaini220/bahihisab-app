import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useAppQClient } from '@/core/hooks/useAppQClient';
import { useAuthStore } from '@/core/store/auth.store';
import { queryKeys } from '@/core/constants/queryKeys';
import { GroupItem, GroupType } from '@/features/groups/types';
import { AppContact } from '@/core/store/contact.store';
import { FriendItem } from '@/features/friends/types';

import { routes } from '@/core/navigation/routes';

export const useAddFriend = (options?: {
  onSuccess?: (data: GroupItem, friendItem?: FriendItem) => void;
  navigateOnSuccess?: boolean;
  returnToTransaction?: boolean;
}) => {
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.user);
  const { updateCache, invalidateCache, queryClient } = useAppQClient();

  const { mutate: createFriendGroup, isPending } = useAppMutation<GroupItem, any>({
    endpoint: '/groups',
    method: 'POST',
    showSuccessToast: true,
    showErrorToast: true,
    invalidateKeys: [
      queryKeys.friendsList,
      queryKeys.myFriends,
      queryKeys.friendGroupsList,
      queryKeys.dashboard,
    ],
  });

  const addFriend = useCallback((contact: AppContact) => {
    createFriendGroup({
      name: `${contact.name} & ${currentUser?.name || 'Me'}`,
      group_type: GroupType.FRIEND,
      description: '',
      members: [
        {
          name: contact.name,
          phone: contact.phone,
        },
      ],
      currency: currentUser?.currency || 'INR',
    }, {
      onSuccess: (rawResponse, variables) => {
        // API response may be double-nested, e.g., { data: { id: '...' }, requestId: null }
        // We unwrap it safely here
        let groupData = rawResponse as any;
        while (groupData?.data && (groupData.data.id || groupData.data.group_type)) {
          groupData = groupData.data;
        }

        // Extract the original contact name from the request payload
        const originalContactName = variables?.members?.[0]?.name || contact.name || 'Friend';
        const originalContactPhone = variables?.members?.[0]?.phone || contact.phone || '';
        const normalizedUserId = currentUser?.id ? String(currentUser.id).toLowerCase() : '';

        groupData.display_title = groupData.display_title || originalContactName;
        groupData.display_subtitle = groupData.display_subtitle || originalContactPhone;

        // Override the other member's name in the group data before caching
        if (groupData.members) {
          groupData.members = groupData.members.map((m: any) => {
            const isOther = normalizedUserId
              ? String(m.user_id).toLowerCase() !== normalizedUserId
              : m.phone_number !== currentUser?.phone;
            if (isOther) {
              return { ...m, name: m.name || originalContactName, phone_number: m.phone_number || originalContactPhone };
            }
            return m;
          });
        }

        // 1. Update Friends Infinite List Cache (optimistic prepend if cache exists)
        updateCache<GroupItem>({
          type: 'add',
          queryKey: queryKeys.friendsList,
          data: groupData,
          isInfinite: true,
        });

        // 2. Pre-populate group details cache so sub-screens/selectors find it instantly
        queryClient.setQueryData(queryKeys.group(groupData.id), groupData);

        // 3. Find friend member accurately
        const friendMember = groupData.members?.find((m: any) => {
          if (normalizedUserId && m.user_id) {
            return String(m.user_id).toLowerCase() !== normalizedUserId;
          }
          if (currentUser?.phone && m.phone_number) {
            return m.phone_number !== currentUser.phone;
          }
          return true;
        });

        const friendUserId = friendMember?.user_id
          ? String(friendMember.user_id)
          : (contact.id && !contact.id.startsWith('virtual_') ? contact.id : `virtual_${Date.now()}`);

        const friendItem: FriendItem = {
          id: friendUserId,
          name: friendMember?.name || originalContactName,
          phone: friendMember?.phone_number || originalContactPhone,
          avatar: friendMember?.avatar ? {
            id: friendMember.avatar.id || '',
            is_public: friendMember.avatar.is_public ?? true,
            url: friendMember.avatar.url,
            mime_type: friendMember.avatar.mime_type || ''
          } : null,
          friend_group_id: groupData.id,
        };

        updateCache<FriendItem>({
          type: 'add',
          queryKey: queryKeys.myFriends,
          data: friendItem,
        });

        if (options?.onSuccess) {
          setTimeout(() => {
            options.onSuccess!(groupData, friendItem);
          }, 50);
        }

        if (options?.navigateOnSuccess !== false) {
          setTimeout(() => {
            if (options?.returnToTransaction) {
              router.replace(
                routes.transaction.add({
                  groupId: groupData.id,
                  groupType: groupData.group_type,
                  friendId: String(friendItem.id),
                  transactionType: 'SETTLEMENT',
                })
              );
            } else {
              router.push(
                routes.group.detail(groupData.id, {
                  groupType: groupData.group_type,
                  friendId: String(friendItem.id),
                })
              );
            }
          }, 150);
        }
      }
    });
  }, [currentUser, createFriendGroup, options, updateCache, invalidateCache, router]);

  return {
    addFriend,
    isPending,
  };
};
