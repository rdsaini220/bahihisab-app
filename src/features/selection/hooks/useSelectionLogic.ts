import { useState, useMemo, useEffect, useCallback } from 'react';
import { AppState } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useContacts } from '@/core/hooks/useContacts';
import { useMyGroups } from '@/features/groups/hooks/useGroupsList';
import { useSelectionStore } from '@/core/store/selection.store';
import { useAddFriend } from './useAddFriend';
import { SelectionMode, UnifiedSelectionItem } from '../types';
import { AppContact } from '@/core/store/contact.store';
import { GroupItem, MyGroupItem } from '@/features/groups/types';
import { FriendItem } from '@/features/friends/types';
import { useDebounce } from '@/core/hooks/useDebounce';
import { toast } from '@/components/primitives/toast';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { useGroupDetailsQuery, groupDetailsQueryKeys } from '@/features/group-details/hooks/useGroupDetails';
import { isValidPhoneNumber } from '@/utils/validation';

/**
 * Custom hook encapsulating all the selection logic for SelectionScreen.
 * Handles search filtering, dynamic categorization (groups, friends, contacts),
 * multi-select handling, contacts permission tracking, and friend adding mutation.
 */
export interface SelectionLogicConfig {
  mode?: SelectionMode;
  limit?: number;
  showGroups?: boolean;
  showFriends?: boolean;
  showContacts?: boolean;
  showVirtualUserOption?: boolean;
  navigateOnSuccess?: boolean;
  onFriendAdded?: (data: GroupItem, friendItem?: FriendItem) => void;
  groupId?: string;
}

export const useSelectionLogic = (config?: SelectionLogicConfig) => {
  const router = useRouter();
  const searchParams = useLocalSearchParams();

  // Route parameters and configurations (Config overrides params)
  const mode = config?.mode ?? (searchParams.mode as SelectionMode) ?? 'groupMembers';
  const limit = config?.limit ?? (searchParams.limit ? parseInt(searchParams.limit as string, 10) : undefined);
  const groupId = config?.groupId ?? (typeof searchParams.groupId === 'string' ? searchParams.groupId : undefined);

  const showGroups = config?.showGroups ?? (searchParams.showGroups === 'true' || mode === 'aiContext');
  const showFriends = config?.showFriends ?? (searchParams.showFriends !== 'false' && mode !== 'addFriend');
  const showContacts = config?.showContacts ?? (searchParams.showContacts !== 'false');
  const showVirtualUserOption = config?.showVirtualUserOption ?? (searchParams.showVirtualUserOption !== 'false' && mode !== 'aiContext');
  const navigateOnSuccess = config?.navigateOnSuccess ?? true;
  const returnToTransaction = searchParams.returnToTransaction === 'true';

  const isMultiSelect = mode !== 'addFriend' && (mode === 'groupMembers' || limit !== 1);

  // Global store actions & states
  const { tempSelectedContacts, setTempSelectedContacts, setSelectedItems, clearTempSelectedContacts } = useSelectionStore();

  // Fetch group details if groupId is provided (to exclude already added members)
  const { data: groupDetails } = useGroupDetailsQuery(groupId || '');

  const existingMemberPhones = useMemo(() => {
    if (!groupId || !groupDetails?.members) return new Set<string>();
    return new Set(
      groupDetails.members
        .map((m) => {
          const digits = (m.phone_number || '').replace(/\D/g, '');
          return digits.length >= 10 ? digits.slice(-10) : digits;
        })
        .filter(Boolean)
    );
  }, [groupId, groupDetails?.members]);

  // Local state
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 150);
  const [showVirtualModal, setShowVirtualModal] = useState(false);
  const [confirmInviteContact, setConfirmInviteContact] = useState<AppContact | null>(null);
  const [showLimitModal, setShowLimitModal] = useState(false);

  // Selected item tracking map (key -> item)
  const [selectedMap, setSelectedMap] = useState<Map<string, AppContact | GroupItem | MyGroupItem>>(() => {
    const initialMap = new Map<string, AppContact | GroupItem | MyGroupItem>();
    if (mode === 'groupMembers') {
      tempSelectedContacts.forEach((contact) => {
        initialMap.set(`contact-${contact.phone}`, contact);
      });
    }
    return initialMap;
  });

  // Group member addition mutation
  const { mutate: addMembers, isPending: isAddingMembers } = useAppMutation<
    unknown,
    { members: { name: string; phone: string }[] }
  >({
    endpoint: groupId ? `/groups/${groupId}/members` : '',
    method: 'POST',
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Members added successfully',
    invalidateKeys: groupId
      ? [
        groupDetailsQueryKeys.groupDetails(groupId),
        groupDetailsQueryKeys.groupBalances(groupId),
        queryKeys.dashboard,
        queryKeys.groups,
        queryKeys.myGroups,
        queryKeys.myFriends,
      ]
      : [],
    mutationOptions: {
      onSuccess: () => {
        clearTempSelectedContacts();
        setSelectedMap(new Map());
        router.back();
      },
    },
  });

  // Friend addition mutation
  const { addFriend, isPending: isCreatingFriend } = useAddFriend({
    navigateOnSuccess,
    returnToTransaction,
    onSuccess: (data, friendItem) => {
      setConfirmInviteContact(null);
      if (config?.onFriendAdded) {
        config.onFriendAdded(data, friendItem);
      }
    },
  });

  // Social hooks (Contacts & Friends)
  const {
    contacts,
    friends,
    isSyncingContacts,
    isLoadingFriends,
    permissionGranted,
    ensurePermission,
    syncContacts,
    refreshContacts,
    addContact,
  } = useContacts();

  // Groups list hook
  const { groupsList, isLoading: isLoadingGroups, refetch: refetchGroups } = useMyGroups();

  // Manual & user-initiated sync handler
  const handleSyncContacts = useCallback(
    async (showToastNotification = true) => {
      if (isSyncingContacts) return;
      try {
        const [contactsSuccess] = await Promise.all([
          refreshContacts(),
          refetchGroups(),
        ]);
        if (showToastNotification) {
          if (contactsSuccess) {
            toast.success('Synced successfully');
          } else {
            toast.error('Failed to sync contacts');
          }
        }
      } catch {
        if (showToastNotification) {
          toast.error('Failed to sync contacts');
        }
      }
    },
    [isSyncingContacts, refreshContacts, refetchGroups]
  );

  // Auto request contacts permission on load if option enabled
  useEffect(() => {
    if (showContacts && !permissionGranted) {
      ensurePermission();
    }
  }, [showContacts, permissionGranted, ensurePermission]);

  // Auto re-sync when app returns from background (e.g. user added a contact in phone book)
  useEffect(() => {
    if (!showContacts) return;

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && permissionGranted && !isSyncingContacts) {
        handleSyncContacts(false);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [showContacts, permissionGranted, isSyncingContacts, handleSyncContacts]);

  // Confirmation trigger for adding a direct friend
  const handleConfirmAddFriend = useCallback(() => {
    if (!confirmInviteContact) return;
    addFriend(confirmInviteContact);
  }, [confirmInviteContact, addFriend]);

  // Handles adding/removing selection maps safely
  const handleToggleSelection = useCallback(
    (item: AppContact | GroupItem | MyGroupItem, type: 'group' | 'friend' | 'contact') => {
      if (isAddingMembers) return;

      const isGroup = type === 'group';
      const key = isGroup ? `group-${item.id}` : `contact-${(item as AppContact).phone}`;

      // Single select mode
      if (!isMultiSelect) {
        if (mode === 'addFriend') {
          setConfirmInviteContact(item as AppContact);
        } else {
          const nextMap = new Map<string, AppContact | GroupItem | MyGroupItem>();
          nextMap.set(key, item);
          setSelectedMap(nextMap);

          if (isGroup) {
            setSelectedItems([item]);
          } else {
            setTempSelectedContacts([item as AppContact]);
            setSelectedItems([item]);
          }
          router.back();
        }
        return;
      }

      // Multi-select mode
      setSelectedMap((prev) => {
        const next = new Map(prev);
        if (next.has(key)) {
          next.delete(key);
        } else {
          if (limit && next.size >= limit) {
            setShowLimitModal(true);
            return prev;
          }
          next.set(key, item);
        }
        return next;
      });
    },
    [isMultiSelect, isAddingMembers, mode, limit, setSelectedItems, setTempSelectedContacts, router]
  );

  // Submit action for multi-select
  const handleDone = useCallback(() => {
    if (isAddingMembers) return;

    const values = Array.from(selectedMap.values());
    if (values.length === 0) return;

    if (mode === 'groupMembers' && groupId) {
      const membersPayload = values.map((item) => ({
        name: item.name || 'Member',
        phone: (item as AppContact).phone || '',
      }));
      addMembers({ members: membersPayload });
      return;
    }

    if (mode === 'groupMembers') {
      setTempSelectedContacts(values as AppContact[]);
    } else {
      setSelectedItems(values);
    }
    router.back();
  }, [selectedMap, mode, groupId, isAddingMembers, addMembers, setTempSelectedContacts, setSelectedItems, router]);

  // Virtual offline contact creation handler
  const handleVirtualUserCreated = useCallback(
    (contact: AppContact) => {
      setShowVirtualModal(false);
      addContact(contact);
      if (mode === 'addFriend') {
        setConfirmInviteContact(contact);
      } else {
        setSelectedMap((prev) => {
          const next = new Map(prev);
          if (!isMultiSelect) next.clear();
          next.set(`contact-${contact.phone}`, contact);
          return next;
        });
      }
    },
    [mode, isMultiSelect, addContact]
  );

  // Memoized query filter data
  const listData = useMemo(() => {
    const query = debouncedSearch.toLowerCase().trim();
    const items: UnifiedSelectionItem[] = [];

    // Filter and add groups
    if (showGroups) {
      const filteredGroups = groupsList.filter((g) => g.name.toLowerCase().includes(query));
      if (filteredGroups.length > 0) {
        items.push({ type: 'header', title: 'Groups' });
        filteredGroups.forEach((g) => items.push({ type: 'group', data: g, section: 'groups' }));
      }
    }

    // Filter and add friends (excluding existing group members)
    if (showFriends) {
      const filteredFriends = friends.filter((f) => {
        const friendDigits = (f.phone || '').replace(/\D/g, '');
        const friend10 = friendDigits.length >= 10 ? friendDigits.slice(-10) : friendDigits;
        if (friend10 && existingMemberPhones.has(friend10)) {
          return false;
        }
        return (f.name?.toLowerCase() || '').includes(query) || (f.phone || '').includes(query);
      });
      if (filteredFriends.length > 0) {
        items.push({ type: 'header', title: 'Friends' });
        filteredFriends.forEach((f) =>
          items.push({
            type: 'friend',
            data: { id: f.id, name: f.name || 'Unknown', phone: f.phone || '', avatar: f.avatar?.url || undefined, friend_group_id: f.friend_group_id },
            section: 'friends',
          })
        );
      }
    }

    // Filter and add contacts (excluding friends already shown and existing group members)
    if (showContacts && permissionGranted) {
      // Use the last 10 digits to avoid country code mismatches (e.g., +91 98... vs 098...)
      const friendPhones = new Set(
        friends
          .map((f) => {
            const digits = (f.phone || '').replace(/\D/g, '');
            return digits.length >= 10 ? digits.slice(-10) : digits;
          })
          .filter(Boolean)
      );

      const filteredContacts = contacts.filter((c) => {
        const phoneToValidate = c.phone || c.originalPhone || '';
        if (!isValidPhoneNumber(phoneToValidate)) {
          return false;
        }

        const contactDigits = c.phone.replace(/\D/g, '');
        const contact10 = contactDigits.length >= 10 ? contactDigits.slice(-10) : contactDigits;
        if (contact10 && existingMemberPhones.has(contact10)) {
          return false;
        }
        const searchStr = c.normalizedPhone || c.phone;
        const matchesQuery = c.name.toLowerCase().includes(query) || searchStr.includes(query);

        const alreadyFriend = friendPhones.has(contact10);
        return matchesQuery && !alreadyFriend;
      });

      if (filteredContacts.length > 0) {
        items.push({ type: 'header', title: 'Contacts' });
        filteredContacts.forEach((c) => items.push({ type: 'contact', data: c, section: 'contacts' }));
      }
    }

    return items;
  }, [
    debouncedSearch,
    showGroups,
    groupsList,
    showFriends,
    friends,
    showContacts,
    permissionGranted,
    contacts,
    existingMemberPhones,
  ]);

  // Screen header title calculation
  const getHeaderTitle = () => {
    if (mode === 'addFriend') return 'Add New Friend';
    if (mode === 'groupMembers') return 'Select Members';
    return 'Select Contact';
  };

  return {
    search,
    setSearch,
    debouncedSearch,
    showVirtualModal,
    setShowVirtualModal,
    confirmInviteContact,
    setConfirmInviteContact,
    selectedMap,
    isCreatingFriend,
    contacts,
    friends,
    isSyncingContacts,
    isLoadingFriends,
    isLoadingGroups,
    permissionGranted,
    ensurePermission,
    listData,
    isMultiSelect,
    showVirtualUserOption,
    showGroups,
    showContacts,
    showFriends,
    getHeaderTitle,
    handleConfirmAddFriend,
    handleToggleSelection,
    handleDone,
    handleVirtualUserCreated,
    handleSyncContacts,
    syncContacts,
    refreshContacts,
    refetchGroups,
    limit,
    showLimitModal,
    setShowLimitModal,
    isAddingMembers,
  };
};
