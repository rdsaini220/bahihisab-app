import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { EmptyState } from '@/components/feedback/EmptyState';
import { routes } from '@/core/navigation/routes';
import { formatNumber } from '@/utils/formatNumber';
import { cn } from '@/utils/cn';
import { getLedgerLabel } from '@/core/constants/ledgerConfig';
import { useTheme } from '@/core/hooks/useTheme';
import { useFriendLedgerQuery } from '../../hooks/useGroupDetails';
import { SettingsSectionHeader } from '../common/SettingsListRow';

interface FriendLedgersProps {
  friend_user_id: string;
  groupId: string;
  enabled?: boolean;
}

const LedgerSkeleton = () => (
  <View className="bg-card flex-1">
    <SettingsSectionHeader title="Settlements per Group" />
    {[1, 2, 3].map((i, index) => (
      <View
        key={i}
        className={cn(
          'flex-row items-center justify-between px-4 py-3.5',
          index < 2 && 'border-border/55 border-b'
        )}>
        <View className="flex-1 flex-row items-center">
          <View className="bg-muted mr-3.5 h-10 w-10 rounded-full" />
          <View className="flex-1 gap-y-2">
            <View className="bg-muted h-3.5 w-32 rounded-sm" />
            <View className="bg-muted h-2.5 w-24 rounded-sm" />
          </View>
        </View>
        <View className="ml-2 items-end gap-y-1.5">
          <View className="bg-muted h-3.5 w-16 rounded-sm" />
          <View className="bg-muted h-2.5 w-12 rounded-sm" />
        </View>
      </View>
    ))}
  </View>
);

/** Full-bleed Friend Ledger tab aligned with the shared circular Avatar & flat feed style. */
export const FriendLedgers = ({ friend_user_id, groupId, enabled = true }: FriendLedgersProps) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const { data: ledgerSummary, isLoading } = useFriendLedgerQuery(friend_user_id, groupId, enabled);

  if (isLoading) {
    return <LedgerSkeleton />;
  }

  if (!ledgerSummary?.breakdown || ledgerSummary.breakdown.length === 0) {
    return (
      <AppContainer className="py-8">
        <EmptyState
          title="Everything Settled Up!"
          description="There are no active balances between you and this friend."
          icon="checkmark-circle-outline"
        />
      </AppContainer>
    );
  }

  const sortedBreakdown = [...ledgerSummary.breakdown].sort((a, b) => {
    if (a.group_id === groupId) return -1;
    if (b.group_id === groupId) return 1;
    return 0;
  });

  return (
    <View className="bg-card flex-1">
      <SettingsSectionHeader title="Settlements per Group" />

      {sortedBreakdown.map((item, index) => {
        const netAmount = item.type.toLowerCase().includes('you get') ? item.amount : -item.amount;
        const ledgerInfo = getLedgerLabel('SHARED', netAmount);
        const amountColorClass = netAmount > 0 ? 'text-income' : 'text-expense';
        const isCurrentGroup = item.group_id === groupId;
        const showDivider = index < sortedBreakdown.length - 1;

        const rowContent = (
          <View
            className={cn(
              'bg-card flex-row items-center justify-between px-4 py-3.5',
              showDivider && 'border-border/55 border-b'
            )}>
            <View className="mr-3 min-w-0 flex-1 flex-row items-center">
              {isCurrentGroup ? (
                <View className="bg-primary-soft mr-3.5 h-10 w-10 items-center justify-center rounded-full">
                  <Ionicons name="person-outline" size={19} color={colors.primary} />
                </View>
              ) : (
                <View className="mr-3.5">
                  <Avatar name={item.group_name || 'Group'} size="md" />
                </View>
              )}

              <View className="min-w-0 flex-1">
                <Text size="b1" numberOfLines={1} className="text-foreground font-semibold">
                  {isCurrentGroup ? 'Personal Balance' : item.group_name}
                </Text>
                <Text size="l1" variant="muted" numberOfLines={1} className="mt-0.5">
                  {isCurrentGroup ? 'Direct Settlement' : 'Group Balance'}
                </Text>
              </View>
            </View>

            <View className="shrink-0 flex-row items-center gap-x-2">
              <View className="items-end">
                <Text size="b1" className={cn('font-bold', amountColorClass)}>
                  {formatNumber(item.amount, { currency: '₹' })}
                </Text>
                <Text size="l2" variant="muted" className="mt-0.5 font-semibold">
                  {ledgerInfo.text}
                </Text>
              </View>
              {!isCurrentGroup && <Ionicons name="chevron-forward" size={15} color={mutedHex} />}
            </View>
          </View>
        );

        if (isCurrentGroup) {
          return <View key={item.group_id}>{rowContent}</View>;
        }

        return (
          <AppPressable
            key={item.group_id}
            scaleFeedback={false}
            onPress={() =>
              router.push(routes.group.detail(String(item.group_id), { initialTab: 'Ledger' }))
            }>
            {rowContent}
          </AppPressable>
        );
      })}
    </View>
  );
};
