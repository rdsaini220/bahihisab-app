import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { financeColors } from '@/core/theme/colors';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';

interface SplitSummaryBannerProps {
  transactionType: string;
  payerName: string;
  splitLabel: string;
  splitCount: number;
  onPress: () => void;
}

const SplitSummaryBannerComponent: React.FC<SplitSummaryBannerProps> = ({
  transactionType,
  payerName,
  splitLabel,
  splitCount,
  onPress,
}) => {
  const paidPrefix =
    transactionType === 'INCOME'
      ? 'Received by'
      : transactionType === 'INVESTMENT'
        ? 'Invested by'
        : 'Paid by';

  const splitConnector =
    transactionType === 'INCOME'
      ? 'and paid by'
      : transactionType === 'SETTLEMENT' || splitCount === 1
        ? 'and received by'
        : 'and split';

  return (
    <AppPressable
      onPress={onPress}
      scaleFeedback={false}
      className="border-border/80 bg-card mb-4 flex-row items-center justify-between rounded-sm border px-3.5 py-3">
      <View className="mr-2 flex-1 flex-row items-center">
        <View className="bg-settlement-soft border-settlement/25 mr-3 h-10 w-10 items-center justify-center rounded-full border">
          <Ionicons name="swap-horizontal" size={18} color={financeColors.settlement} />
        </View>
        <View className="flex-1 flex-row flex-wrap items-center gap-2">
          <Text variant="default" size="p2" className="text-muted-foreground text-xs font-medium">
            {paidPrefix}
          </Text>
          <View className="bg-income-soft border-income/30 rounded-lg border px-2.5 py-0.5">
            <Text variant="default" size="l2" className="text-income text-xs font-bold">
              {payerName}
            </Text>
          </View>
          <Text variant="default" size="p2" className="text-muted-foreground text-xs font-medium">
            {splitConnector}
          </Text>
          <View className="bg-settlement-soft border-settlement/30 rounded-lg border px-2.5 py-0.5">
            <Text variant="default" size="l2" className="text-settlement text-xs font-bold">
              {splitLabel}
            </Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-down" size={16} color={financeColors.settlement} />
    </AppPressable>
  );
};

export const SplitSummaryBanner = memo(SplitSummaryBannerComponent);
