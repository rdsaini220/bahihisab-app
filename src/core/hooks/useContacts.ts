import { useCallback, useEffect, useMemo } from 'react';
import * as Contacts from 'expo-contacts';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useContactStore } from '@/core/store/contact.store';
import { FriendItem } from '@/features/friends/types';
import { queryKeys } from '@/core/constants/queryKeys';

const EMPTY_FRIENDS: FriendItem[] = [];

export const useContacts = () => {
  const {
    contacts,
    isSyncing,
    hasSynced,
    permissionGranted,
    checkPermission,
    syncContacts,
    addContact,
  } = useContactStore();

  const {
    data: friendsData,
    isLoading: isLoadingFriends,
    refetch: refetchFriends,
  } = useAppQuery<FriendItem[]>({
    queryKey: queryKeys.myFriends,
    endpoint: '/groups/my-friends',
    policy: 'list',
  });

  // 2. Centralized Permission & Sync Logic
  const ensurePermission = useCallback(
    async (forcePrompt = false) => {
      const { status: currentStatus } = await Contacts.getPermissionsAsync();

      if (currentStatus === 'granted') {
        if (!permissionGranted) await checkPermission();
        return true;
      }

      if (forcePrompt || currentStatus === 'undetermined') {
        const { status: newStatus } = await Contacts.requestPermissionsAsync();
        if (newStatus === 'granted') {
          await checkPermission();
          await syncContacts(true);
          return true;
        }
      }

      return false;
    },
    [permissionGranted, checkPermission, syncContacts]
  );

  // Force refresh contacts & friends from source
  const refreshContacts = useCallback(async () => {
    const hasPermission = await ensurePermission(true);
    if (!hasPermission) return false;
    const [syncResult] = await Promise.all([syncContacts(true), refetchFriends()]);
    return !!syncResult;
  }, [ensurePermission, syncContacts, refetchFriends]);

  // 3. Optimized Auto-sync: triggers only once when permission is granted and contacts haven't been synced
  useEffect(() => {
    if (permissionGranted && !hasSynced && !isSyncing) {
      syncContacts();
    }
  }, [permissionGranted, hasSynced, isSyncing, syncContacts]);

  const stableFriends = useMemo(
    () => (Array.isArray(friendsData) ? friendsData : EMPTY_FRIENDS),
    [friendsData]
  );

  return {
    // Data
    contacts, // Local contacts
    friends: stableFriends, // Backend friends (referentially stable fallback)
    isSyncingContacts: isSyncing,
    isLoadingFriends,
    permissionGranted,
    hasSynced,

    // Actions
    ensurePermission,
    syncContacts,
    refreshContacts,
    refetchFriends,
    addContact,
  };
};
