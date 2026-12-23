import React, { useCallback, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { queryKeys } from '@/core/constants/queryKeys';
import { routes } from '@/core/navigation/routes';
import { groupDetailsQueryKeys, useGroupDetailsQuery } from '../hooks/useGroupDetails';
import { ImportTransactions } from '../components/common/import/ImportTransactions';

export const GroupImportScreen: React.FC = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { normalScrollStyle } = useSafeAreaPadding();
  const { groupId, groupName, displayTitle, friendId } = useLocalSearchParams<{
    groupId: string;
    groupName?: string;
    displayTitle?: string;
    friendId?: string;
  }>();

  const { data: groupDetails } = useGroupDetailsQuery(groupId || '');

  const memberNames = useMemo(
    () => (groupDetails?.members || []).map((m) => m.name || '').filter(Boolean),
    [groupDetails?.members]
  );

  const headerSubtitle =
    displayTitle ||
    groupDetails?.display_title ||
    groupDetails?.name ||
    groupName ||
    'Group Import';

  const handleClose = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.home);
    }
  }, [router]);

  const handleSuccess = useCallback(() => {
    if (groupId) {
      void queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupLedger(groupId) });
      void queryClient.invalidateQueries({
        queryKey: groupDetailsQueryKeys.groupBalances(groupId),
      });
      void queryClient.invalidateQueries({
        queryKey: groupDetailsQueryKeys.groupTransactions(groupId),
      });
      void queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupDetails(groupId) });
      void queryClient.invalidateQueries({
        queryKey: groupDetailsQueryKeys.groupActivityLog(groupId),
      });
      if (friendId) {
        void queryClient.invalidateQueries({
          queryKey: groupDetailsQueryKeys.friendLedger(friendId, groupId),
        });
        void queryClient.invalidateQueries({
          queryKey: groupDetailsQueryKeys.friendTransactions(friendId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      void queryClient.invalidateQueries({ queryKey: queryKeys.groups });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myGroups });
    }
    handleClose();
  }, [friendId, groupId, handleClose, queryClient]);

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="Import Transactions"
        subtitle={headerSubtitle}
        showBackButton
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={normalScrollStyle}
        className="bg-card flex-1">
        <View className="flex-1 pb-6">
          <ImportTransactions
            groupId={groupId || ''}
            onBack={handleClose}
            onSuccess={handleSuccess}
            enabled={Boolean(groupId)}
            memberNames={memberNames}
            currency={groupDetails?.currency}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};
