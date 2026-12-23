import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Button } from '@/components/ui/atoms/Button';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Header } from '@/components/ui/organisms/Header';
import { EmptyState } from '@/components/feedback/EmptyState';
import {
  useGroupBalancesQuery,
  useGroupLedgerQuery,
  useGroupDetailsQuery,
  groupDetailsQueryKeys,
} from '../hooks/useGroupDetails';
import { BalanceDetail } from '../types';
import { formatNumber } from '@/utils/formatNumber';
import { cn } from '@/utils/cn';
import { BALANCE_STATUS_CONFIG } from '@/core/constants/ledgerConfig';
import SettleUpSkeleton from '../components/common/SettleUpSkeleton';
import { useAuthStore } from '@/core/store/auth.store';
import { deriveBalancesFromLedger } from '../utils/groupDetailsHelper';
import { routes } from '@/core/navigation/routes';

export const SettleUpScreen = () => {
  const router = useRouter();
  const searchParams = useLocalSearchParams<{
    id?: string;
    groupId?: string;
    groupName?: string;
    groupType?: string;
  }>();

  const groupId = searchParams.id || searchParams.groupId || '';
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const myId = useAuthStore((state) => state.user?.id);

  const [refreshing, setRefreshing] = useState(false);
  const [selectedMember, setSelectedMember] = useState<BalanceDetail | null>(null);

  const { data: groupDetails } = useGroupDetailsQuery(groupId || '');

  const resolvedGroupName = groupDetails?.name || searchParams.groupName || '';
  const resolvedGroupType = groupDetails?.group_type || searchParams.groupType || 'SHARED';

  const transactionType = 'SETTLEMENT';

  const {
    data: balanceData,
    isLoading: isBalancesLoading,
    error: balancesError,
    refetch: refetchBalances,
  } = useGroupBalancesQuery(groupId || '');

  const {
    data: ledgerData,
    isLoading: isLedgerLoading,
    error: ledgerError,
    refetch: refetchLedger,
  } = useGroupLedgerQuery(groupId || '');

  // Balances are financial data: always revalidate when returning to this screen.
  // A change made by another group member cannot invalidate this device's cache.
  useFocusEffect(
    useCallback(() => {
      if (groupId) {
        void refetchBalances();
        void refetchLedger();
      }
    }, [groupId, refetchBalances, refetchLedger])
  );

  // 🔄 Manual Pull-To-Refresh on SettleUpScreen
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (groupId) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupBalances(groupId) }),
          queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupLedger(groupId) }),
          queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupDetails(groupId) }),
          refetchBalances(),
          refetchLedger(),
        ]);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const isLoading = isBalancesLoading && isLedgerLoading;
  const error = balancesError && ledgerError;

  const { balances, overallStatus } = React.useMemo(() => {
    const rawBalances = balanceData?.balances?.filter((b) => b.amount > 0) || [];
    if (rawBalances.length > 0) {
      return {
        balances: rawBalances,
        overallStatus: balanceData?.overall_status || 'Group Balances',
      };
    }

    if (ledgerData?.ledgers) {
      const derived = deriveBalancesFromLedger(ledgerData.ledgers, String(myId || ''));
      return {
        balances: derived.balances,
        overallStatus: derived.overallStatus,
      };
    }

    return { balances: [], overallStatus: 'Group Balances' };
  }, [balanceData, ledgerData, myId]);

  const handleSettlePress = () => {
    if (!selectedMember) return;

    const payerId = selectedMember.status === 'YOU_GET' ? selectedMember.user_id : 'me';

    router.push(
      routes.transaction.add({
        groupId,
        payerId,
        friendId: selectedMember.user_id,
        amount: String(selectedMember.amount),
        transactionType: 'SETTLEMENT',
        description: `Settling up with ${selectedMember.user_name}`,
      })
    );
  };

  const handleAddTransactionPress = () => {
    router.push(
      routes.transaction.add({
        groupId,
        groupType: (resolvedGroupType as any) || 'SHARED',
        transactionType,
      })
    );
  };

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="Settle Up"
        subtitle={resolvedGroupName || undefined}
        showBackButton
      />

      <View className="bg-background flex-1">
        {isLoading ? (
          <SettleUpSkeleton />
        ) : error ? (
          <View className="flex-1 px-4 pt-4">
            <EmptyState
              type="error"
              title="Failed to load balances"
              description="Something went wrong while fetching group balances."
              actionLabel="Try Again"
              onAction={handleRefresh}
            />
          </View>
        ) : balances.length === 0 ? (
          <ScrollView
            contentContainerStyle={{
              paddingTop: 16,
              paddingHorizontal: 16,
              paddingBottom: 24,
            }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            className="flex-1">
            <EmptyState
              title="All Settled Up!"
              description="No outstanding balances in this group."
              icon="checkmark-done"
              actionLabel="Add Transaction"
              onAction={handleAddTransactionPress}
              buttonVariant="primary"
            />
          </ScrollView>
        ) : (
          <View className="flex-1">
            <View className="bg-muted/20 border-border/40 border-b px-4 py-3">
              <Text className="text-foreground font-extrabold" size="p2">
                {overallStatus || 'Group Balances'}
              </Text>
            </View>

            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  colors={[colors.primary]}
                  tintColor={colors.primary}
                />
              }>
              <View className="gap-y-3 p-4">
                {balances.map((item) => {
                  const isSelected = selectedMember?.user_id === item.user_id;
                  const config = BALANCE_STATUS_CONFIG[
                    item.status as keyof typeof BALANCE_STATUS_CONFIG
                  ] || {
                    text: String(item.status).toLowerCase(),
                    colorClass: 'text-foreground',
                    prefix: '',
                  };

                  return (
                    <TouchableOpacity
                      key={item.user_id}
                      activeOpacity={0.7}
                      onPress={() => setSelectedMember(item)}
                      className={cn(
                        'bg-card flex-row items-center justify-between rounded-md border p-4 transition-all',
                        isSelected ? 'border-primary bg-primary/5' : 'border-border/60'
                      )}>
                      <View className="mr-3 flex-1 flex-row items-center">
                        {/* Custom Selector indicator */}
                        <View className="mr-3 items-center justify-center">
                          <View
                            className={cn(
                              'h-5 w-5 items-center justify-center rounded-full border',
                              isSelected ? 'border-primary bg-primary' : 'border-border/80'
                            )}>
                            {isSelected && <View className="bg-card h-2.5 w-2.5 rounded-full" />}
                          </View>
                        </View>

                        <View className="bg-muted border-border/60 rounded-full border p-0.5">
                          <Avatar
                            source={item.avatar?.url || undefined}
                            name={item.user_name || 'User'}
                            size="md"
                          />
                        </View>

                        <View className="ml-3 flex-1">
                          <Text className="text-foreground font-black" size="p2" numberOfLines={1}>
                            {item.user_name}
                          </Text>
                        </View>
                      </View>

                      <View className="items-end">
                        <Text className={cn('font-black', config.colorClass)} size="p1">
                          {config.prefix}
                          {formatNumber(item.amount, { currency: item.currency })}
                        </Text>
                        <Text className="text-muted-foreground mt-0.5 text-[9px] font-extrabold tracking-wider uppercase">
                          {config.text}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <ScreenFooter variant="card">
              <Button
                label={
                  selectedMember
                    ? `Settle ${formatNumber(selectedMember.amount, { currency: selectedMember.currency })} with ${selectedMember.user_name}`
                    : 'Select a member to settle up'
                }
                onPress={handleSettlePress}
                disabled={!selectedMember}
              />
            </ScreenFooter>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
};
