import { useState, useMemo } from 'react';
import { useGroupsList } from '@/features/groups/hooks/useGroupsList';
import { useFriendsList } from '@/features/friends/hooks/useFriendsList';
import { enrichFriendItem } from '@/features/friends/utils/friendHelper';
import { useAuthStore } from '@/core/store/auth.store';

export const useSearch = () => {
  const user = useAuthStore((state) => state.user);
  const [query, setQuery] = useState('');

  const { groupsList, isLoading: isGroupsLoading } = useGroupsList();
  const { friendsList, isLoading: isFriendsLoading } = useFriendsList();

  const isLoading = isGroupsLoading || isFriendsLoading;

  // Filter groups
  const filteredGroups = useMemo(() => {
    if (!query.trim()) return groupsList.slice(0, 5); // show recent 5 by default
    return groupsList.filter((g) =>
      g.name?.toLowerCase().includes(query.toLowerCase()) ||
      g.description?.toLowerCase().includes(query.toLowerCase())
    );
  }, [groupsList, query]);

  // Enrich & filter friends
  const enrichedFriends = useMemo(() => {
    return friendsList.map((item) => enrichFriendItem(item, user?.id));
  }, [friendsList, user?.id]);

  const filteredFriends = useMemo(() => {
    if (!query.trim()) return enrichedFriends.slice(0, 5); // show recent 5 by default
    return enrichedFriends.filter((f) => {
      const matchName = f.name?.toLowerCase().includes(query.toLowerCase());
      const matchPhone = f.friend_phone?.includes(query);
      return matchName || matchPhone;
    });
  }, [enrichedFriends, query]);

  const hasResults = filteredGroups.length > 0 || filteredFriends.length > 0;

  type SearchListItem = 
    | { type: 'header'; title: string }
    | { type: 'group'; item: (typeof filteredGroups)[0]; isLast: boolean }
    | { type: 'friend'; item: (typeof filteredFriends)[0]; isLast: boolean };

  // Build combined data list for Section-like Rendering
  const listData = useMemo(() => {
    const data: SearchListItem[] = [];
    if (filteredGroups.length > 0) {
      data.push({ type: 'header', title: 'Groups' });
      filteredGroups.forEach((item, index) => {
        data.push({
          type: 'group',
          item,
          isLast: index === filteredGroups.length - 1,
        });
      });
    }
    if (filteredFriends.length > 0) {
      data.push({ type: 'header', title: 'Friends' });
      filteredFriends.forEach((item, index) => {
        data.push({
          type: 'friend',
          item,
          isLast: index === filteredFriends.length - 1,
        });
      });
    }
    return data;
  }, [filteredGroups, filteredFriends]);

  return {
    query,
    setQuery,
    isLoading,
    hasResults,
    listData,
  };
};
