import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { GroupTypeUnion } from '@/core/navigation/types';

import { useAuthStore } from '@/core/store/auth.store';
import { formatPhoneNumber, getContactDisplayName } from '@/utils/contactHelper';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { Header } from '@/components/ui/organisms/Header';
import { EmptyState } from '@/components/feedback/EmptyState';
import { GroupDetailsScreenSkeleton } from '../components/common/GroupDetailsScreenSkeleton';
import { GroupHeaderActions } from '../components/common/GroupHeaderChrome';

import { useGroupDetailsQuery } from '../hooks/useGroupDetails';
import { GroupDetailsContent } from '../components/groups/GroupDetailsContent';
import { FriendDetailsContent } from '../components/friends/FriendDetailsContent';

export const GroupDetailsScreen: React.FC = () => {
  const router = useRouter();
  const { id, groupType, friendId, friendPhone, phone, initialTab } = useLocalSearchParams<{
    id: string | string[];
    groupType?: GroupTypeUnion;
    friendId?: string;
    friendPhone?: string;
    phone?: string;
    initialTab?: 'Feed' | 'Ledger' | 'Members' | 'Manage';
  }>();
  const resolvedGroupId = Array.isArray(id) ? id[0] || '' : id || '';

  const { user } = useAuthStore();
  const myId = user?.id || 'me';

  // Fetch core group details
  const {
    data: groupDetails,
    isLoading: isGroupLoading,
    isError: isGroupError,
    error: groupError,
    refetch: refetchGroup,
  } = useGroupDetailsQuery(resolvedGroupId);

  // Derive type of group
  const resolvedGroupType: GroupTypeUnion = (groupDetails?.group_type ||
    groupType ||
    'SHARED') as GroupTypeUnion;
  const isFriendGroup = resolvedGroupType === 'FRIEND';

  // Find friend ID if not directly supplied in query params
  const otherMember = groupDetails?.members?.find((m) => m.user_id !== myId);
  const resolvedFriendId = friendId || otherMember?.user_id || '';

  // Direct server-driven Title & Subtitle
  const rawPhone =
    groupDetails?.display_subtitle ||
    groupDetails?.friend_phone ||
    otherMember?.phone_number ||
    friendPhone ||
    phone;

  const rawTitle =
    groupDetails?.display_title ||
    groupDetails?.name ||
    (isFriendGroup ? 'Friend Details' : 'Group Details');

  const headerTitle = isFriendGroup ? getContactDisplayName(rawPhone, rawTitle) : rawTitle;

  const memberCount = groupDetails?.total_members ?? groupDetails?.members?.length ?? 0;
  const isSingleMemberGroup = !isFriendGroup && memberCount <= 1;

  const groupMembersSubtitle = useMemo(() => {
    if (isFriendGroup || isSingleMemberGroup) return undefined;
    const members = groupDetails?.members || [];
    const totalCount = Math.max(memberCount, members.length);
    if (members.length > 0) {
      const sorted = [...members].sort((a, b) =>
        String(a.user_id) === String(myId) ? -1 : String(b.user_id) === String(myId) ? 1 : 0
      );
      const getShortLabel = (m: (typeof members)[number]) => {
        if (String(m.user_id) === String(myId)) return 'You';
        const firstWord = (m.name || 'Member').trim().split(/\s+/)[0] || 'Member';
        return firstWord.length > 12 ? `${firstWord.slice(0, 11)}…` : firstWord;
      };

      if (totalCount <= 3) {
        return sorted.map(getShortLabel).join(', ');
      }
      const preview = sorted.slice(0, 2).map(getShortLabel).join(', ');
      const remaining = totalCount - 2;
      return `${preview}, +${remaining}`;
    }
    return totalCount > 1 ? `${totalCount} members` : undefined;
  }, [isFriendGroup, isSingleMemberGroup, groupDetails?.members, memberCount, myId]);

  const headerSubtitle = isFriendGroup
    ? rawPhone
      ? formatPhoneNumber(rawPhone)
      : undefined
    : groupMembersSubtitle || groupDetails?.display_subtitle || undefined;

  const [overviewTriggerSeq, setOverviewTriggerSeq] = useState(0);

  const handleOpenOverview = useCallback(() => {
    setOverviewTriggerSeq((prev) => prev + 1);
  }, []);

  const handleSettingsPress = useCallback(() => {
    if (!resolvedGroupId) return;
    router.push(routes.group.edit(resolvedGroupId));
  }, [resolvedGroupId, router]);

  const handleInsightsPress = useCallback(() => {
    if (!resolvedGroupId) return;
    router.push(
      routes.group.report(resolvedGroupId, {
        groupName: headerTitle,
      })
    );
  }, [resolvedGroupId, router, headerTitle]);

  const handleRemindPress = useCallback(() => {
    if (!resolvedGroupId) return;
    if (isFriendGroup) {
      const friendName = otherMember?.name || undefined;
      router.push(
        routes.group.reminders(resolvedGroupId, {
          groupName: groupDetails?.name || '',
          displayTitle: friendName ? `${friendName} Reminders` : '',
          friendName: friendName || '',
          friendId: resolvedFriendId || '',
        })
      );
      return;
    }
    router.push(
      routes.group.reminders(resolvedGroupId, {
        groupName: groupDetails?.name || '',
      })
    );
  }, [
    resolvedGroupId,
    isFriendGroup,
    otherMember?.name,
    router,
    groupDetails?.name,
    resolvedFriendId,
  ]);

  const rightActions =
    resolvedGroupId && groupDetails ? (
      <GroupHeaderActions
        onInsightsPress={handleInsightsPress}
        onRemindPress={handleRemindPress}
        onMorePress={handleSettingsPress}
        showInsights
        showRemind={isFriendGroup || !isSingleMemberGroup}
      />
    ) : null;

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title={headerTitle}
        subtitle={headerSubtitle}
        onTitlePress={groupDetails ? handleOpenOverview : undefined}
        onSubtitlePress={groupDetails ? handleOpenOverview : undefined}
        showBackButton
        rightActions={rightActions}
        className="border-0"
      />

      <View className="bg-background flex-1">
        {!resolvedGroupId ? (
          <AppContainer className="flex-1 justify-center">
            <EmptyState
              type="error"
              title="Group not found"
              description="Unable to open this group because the group ID is missing."
              actionLabel="Go Back"
              onAction={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace(routes.tabs.home);
                }
              }}
            />
          </AppContainer>
        ) : isGroupLoading && !groupDetails ? (
          <GroupDetailsScreenSkeleton />
        ) : isGroupError && !groupDetails ? (
          <AppContainer className="flex-1 justify-center">
            <EmptyState
              type="error"
              title="Failed to load group"
              description={groupError?.message || 'Please check your connection and try again.'}
              actionLabel="Try Again"
              onAction={() => void refetchGroup()}
            />
          </AppContainer>
        ) : groupDetails && isFriendGroup ? (
          <FriendDetailsContent
            key={resolvedGroupId}
            groupId={resolvedGroupId}
            friendId={resolvedFriendId}
            groupDetails={groupDetails}
            myId={myId}
            refetchGroup={refetchGroup}
            overviewTriggerSeq={overviewTriggerSeq}
            initialTab={initialTab}
          />
        ) : groupDetails ? (
          <GroupDetailsContent
            key={resolvedGroupId}
            groupId={resolvedGroupId}
            groupDetails={groupDetails}
            myId={myId}
            refetchGroup={refetchGroup}
            overviewTriggerSeq={overviewTriggerSeq}
            initialTab={initialTab}
          />
        ) : (
          <GroupDetailsScreenSkeleton />
        )}
      </View>
    </ScreenContainer>
  );
};
