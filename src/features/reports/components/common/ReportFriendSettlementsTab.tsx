import React, { memo, useCallback, useMemo } from 'react';
import { View, FlatList, ListRenderItem } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { EmptyState } from '@/components/feedback/EmptyState';
import { toast } from '@/components/primitives/toast';
import { queryKeys } from '@/core/constants/queryKeys';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { FriendItem } from '@/features/friends/types';
import { FriendSettlementBreakdownItem } from '@/features/reports/types';
import { formatCurrency } from '@/utils/currency';
import { cn } from '@/utils/cn';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';

import { FriendSettlementCard } from './FriendSettlementCard';
export { FriendSettlementCard };

interface ReportFriendSettlementsTabProps {
  data: FriendSettlementBreakdownItem[];
  totalReceived: number;
  totalPaid: number;
  netBalance: number;
  isLoading?: boolean;
}

export const ReportFriendSettlementsTab = memo(
  ({
    data = [],
    totalReceived,
    totalPaid,
    netBalance,
  }: ReportFriendSettlementsTabProps) => {
    const router = useRouter();
    const { data: myFriendsData } = useAppQuery<FriendItem[]>({
      queryKey: queryKeys.myFriends,
      endpoint: '/groups/my-friends',
      policy: 'list',
    });

    const friendGroupIdByUserId = useMemo(() => {
      const map = new Map<string, string>();
      if (Array.isArray(myFriendsData)) {
        for (const friend of myFriendsData) {
          if (friend.id && friend.friend_group_id) {
            map.set(String(friend.id), String(friend.friend_group_id));
          }
        }
      }
      return map;
    }, [myFriendsData]);

    const handleFriendPress = useCallback(
      (item: FriendSettlementBreakdownItem) => {
        const targetGroupId =
          item.friend_group_id || friendGroupIdByUserId.get(String(item.friend_id));

        if (!targetGroupId) {
          toast.info('No 1-to-1 friend ledger found for this member.');
          return;
        }

        router.push(
          routes.group.detail(targetGroupId, {
            groupType: 'FRIEND',
            friendId: item.friend_id,
            friendPhone: item.phone || undefined,
          })
        );
      },
      [friendGroupIdByUserId, router]
    );

    const keyExtractor = useCallback(
      (item: FriendSettlementBreakdownItem) => item.friend_id,
      []
    );

    const renderItem: ListRenderItem<FriendSettlementBreakdownItem> = useCallback(
      ({ item }) => (
        <FriendSettlementCard
          item={item}
          onPress={() => handleFriendPress(item)}
        />
      ),
      [handleFriendPress]
    );

    const renderHeader = useCallback(
      () => (
        <View>
          {/* Top Settlement Summary Hero Banner */}
          <View className="mb-3 rounded-md border border-border/50 bg-muted/70 p-3.5 dark:bg-card/80">
            <View className="mb-3 flex-row items-center justify-between border-b border-border/30 pb-2.5">
              <Text size="l2" variant="muted" className="text-[11px] font-extrabold uppercase tracking-wider">
                Settlement Net Balance
              </Text>
              <View
                className={cn(
                  'rounded-sm px-2.5 py-0.5',
                  netBalance >= 0 ? 'bg-income-soft' : 'bg-expense-soft'
                )}>
                <Text
                  className={cn(
                    'text-xs font-bold',
                    netBalance >= 0 ? 'text-income' : 'text-expense'
                  )}>
                  {netBalance >= 0 ? 'Net Positive' : 'Net Negative'}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text size="l2" variant="muted" className="mb-0.5">
                  Total Received
                </Text>
                <Text size="p1" className="text-income font-bold">
                  {formatCurrency(totalReceived)}
                </Text>
              </View>

              <View className="bg-border/60 mx-3 h-8 w-px" />

              <View className="flex-1">
                <Text size="l2" variant="muted" className="mb-0.5">
                  Total Paid
                </Text>
                <Text size="p1" className="text-expense font-bold">
                  {formatCurrency(totalPaid)}
                </Text>
              </View>

              <View className="bg-border/60 mx-3 h-8 w-px" />

              <View className="flex-1 items-end">
                <Text size="l2" variant="muted" className="mb-0.5">
                  Net Result
                </Text>
                <Text
                  size="p1"
                  className={cn('font-bold', netBalance >= 0 ? 'text-income' : 'text-expense')}>
                  {formatCurrency(Math.abs(netBalance))}
                </Text>
              </View>
            </View>
          </View>

          {/* Friends Breakdown Section Header */}
          {data.length > 0 && (
            <View className="mb-2.5 flex-row items-center justify-between">
              <Text size="s2" className="text-foreground font-extrabold">
                Friends Breakdown
              </Text>
              <Text size="l2" variant="muted" className="font-semibold">
                {data.length} {data.length === 1 ? 'friend' : 'friends'}
              </Text>
            </View>
          )}
        </View>
      ),
      [data.length, netBalance, totalPaid, totalReceived]
    );

    const renderEmpty = useCallback(
      () => (
        <EmptyState
          title="No Settlements Found"
          description="No friend settlements found for this period."
          icon="swap-horizontal-outline"
          className="my-4"
        />
      ),
      []
    );

    return (
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
      />
    );
  }
);

