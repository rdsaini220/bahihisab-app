import React, { memo, useCallback } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import type { FeedTransactionFilter } from '../../utils/feedFilterOptions';

export type OverviewMetricTone = 'expense' | 'income' | 'investment' | 'settlement';

export interface OverviewMetricTile {
  key: string;
  label: string;
  value: string;
  tone: OverviewMetricTone;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  filterValue?: FeedTransactionFilter;
}

export interface GroupOverviewSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  primaryLabel: string;
  primaryAmount: string;
  secondaryLabel?: string;
  secondaryAmount?: string;
  secondaryTone?: 'income' | 'expense' | 'neutral';
  metrics: readonly OverviewMetricTile[];
  onSelectFilter?: (filter: FeedTransactionFilter) => void;
  onTitlePress?: () => void;
}

const TILE_BORDER_MAP: Record<OverviewMetricTone, string> = {
  expense: 'border-expense/20',
  income: 'border-income/20',
  investment: 'border-investment/20',
  settlement: 'border-settlement/20',
};

const TILE_TINT_MAP: Record<OverviewMetricTone, string> = {
  expense: 'bg-expense/5',
  income: 'bg-income/5',
  investment: 'bg-investment/5',
  settlement: 'bg-settlement/5',
};

const TILE_ICON_TINT_MAP: Record<OverviewMetricTone, string> = {
  expense: 'bg-expense/15',
  income: 'bg-income/15',
  investment: 'bg-investment/15',
  settlement: 'bg-settlement/15',
};

const TILE_VALUE_TEXT_MAP: Record<OverviewMetricTone, string> = {
  expense: 'text-foreground',
  income: 'text-income',
  investment: 'text-investment',
  settlement: 'text-settlement',
};

const TILE_FILTER_MAP: Partial<Record<OverviewMetricTone, FeedTransactionFilter>> = {
  expense: 'EXPENSE',
  income: 'INCOME',
  investment: 'INVESTMENT',
};

const ANDROID_RENDER_EFFECT_API_LEVEL = 31;

const PalmArtwork = memo(function PalmArtwork({ color }: { color: string }) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      className="absolute -top-2 -right-2 h-36 w-40 opacity-25">
      <Svg width="100%" height="100%" viewBox="0 0 180 150" fill={color}>
        <Path d="M25 140 C55 110 125 105 178 132 L178 150 H25 Z" opacity={0.45} />
        <Path d="M85 130 C95 112 130 108 165 128 Z" opacity={0.6} />
        <Path
          d="M126 120 C123 92 124 68 130 44"
          fill="none"
          stroke={color}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <Path d="M130 44 C112 32 92 35 78 46 C96 42 114 44 130 44 Z" />
        <Path d="M130 44 C118 22 100 14 84 18 C102 22 116 32 130 44 Z" />
        <Path d="M130 44 C138 22 156 16 172 24 C156 26 142 34 130 44 Z" />
        <Path d="M130 44 C146 38 164 46 174 60 C158 52 144 48 130 44 Z" />
        <Path d="M130 44 C114 46 100 58 94 72 C108 60 118 52 130 44 Z" />
      </Svg>
    </View>
  );
});

const GroupOverviewSheetComponent: React.FC<GroupOverviewSheetProps> = ({
  visible,
  onClose,
  title = 'Group Overview',
  primaryLabel,
  primaryAmount,
  secondaryLabel,
  secondaryAmount,
  secondaryTone = 'neutral',
  metrics,
  onSelectFilter,
  onTitlePress,
}) => {
  const { colors, isDark } = useTheme();
  const mutedColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  const handleTitlePress = useCallback(() => {
    if (!onTitlePress) return;
    onClose();
    onTitlePress();
  }, [onClose, onTitlePress]);

  const handleTilePress = useCallback(
    (filterValue?: FeedTransactionFilter) => {
      onClose();
      if (filterValue && onSelectFilter) {
        onSelectFilter(filterValue);
      }
    },
    [onClose, onSelectFilter]
  );

  const secondaryColorClass =
    secondaryTone === 'income'
      ? 'text-income'
      : secondaryTone === 'expense'
        ? 'text-expense'
        : 'text-foreground';

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      position="bottom"
      hideHeader
      bottomOffset={6}
      blurIntensity={22}
      androidBlurMethod={
        Platform.OS === 'android' && Platform.Version >= ANDROID_RENDER_EFFECT_API_LEVEL
          ? 'dimezisBlurView'
          : undefined
      }
      backdropClassName={isDark ? 'bg-background/60' : 'bg-foreground/45'}
      className="border-primary/30 bg-card rounded-2xl border p-0 shadow-xl">
      <View className="overflow-hidden rounded-2xl p-5">
        <LinearGradient
          pointerEvents="none"
          colors={[`${colors.primary}15`, `${colors.primary}0F`, `${colors.primary}1A`]}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <PalmArtwork color={colors.primary} />

        <View className="flex-row items-center justify-between">
          {onTitlePress ? (
            <AppPressable
              onPress={handleTitlePress}
              haptic="selection"
              scaleFeedback={false}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`${title}, view reports`}
              className="mr-3 flex-1 flex-row items-center gap-2 self-start">
              <Ionicons name="people-outline" size={20} color={colors.primary} />
              <Text size="b1" numberOfLines={1} className="shrink font-bold tracking-tight">
                {title}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.primary} />
            </AppPressable>
          ) : (
            <View className="flex-1 flex-row items-center gap-2 pr-3">
              <Ionicons name="people-outline" size={20} color={colors.primary} />
              <Text size="b1" numberOfLines={1} className="shrink font-bold tracking-tight">
                {title}
              </Text>
            </View>
          )}

          <AppPressable
            onPress={onClose}
            haptic="selection"
            clipOverflow
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close overview"
            className="border-primary/25 bg-card/85 h-7 w-7 items-center justify-center rounded-full border">
            <Ionicons name="close" size={15} color={mutedColor} />
          </AppPressable>
        </View>

        <View className="mt-4 flex-row">
          <View className="min-w-0 flex-1 justify-center pr-3">
            <Text size="h4" className="font-extrabold tabular-nums">
              {primaryAmount}
            </Text>
            <Text variant="muted" size="l1" numberOfLines={1} className="mt-0.5 font-medium">
              {primaryLabel}
            </Text>
          </View>

          {!!secondaryLabel && !!secondaryAmount && (
            <View className="border-primary/30 min-w-0 flex-1 justify-center border-l pl-4">
              <Text size="h4" className={cn('font-extrabold tabular-nums', secondaryColorClass)}>
                {secondaryAmount}
              </Text>
              <Text variant="muted" size="l1" numberOfLines={1} className="mt-0.5 font-medium">
                {secondaryLabel}
              </Text>
            </View>
          )}
        </View>

        {metrics.length > 0 && (
          <View className="mt-5 flex-row gap-2.5">
            {metrics.map((metric) => {
              const filter = metric.filterValue ?? TILE_FILTER_MAP[metric.tone];
              return (
                <View
                  key={metric.key}
                  className={cn(
                    'bg-card min-w-0 flex-1 rounded-lg border',
                    TILE_BORDER_MAP[metric.tone]
                  )}>
                  <AppPressable
                    onPress={() => handleTilePress(filter)}
                    disabled={!onSelectFilter}
                    haptic="selection"
                    clipOverflow
                    accessibilityRole="button"
                    accessibilityLabel={`${metric.label}, ${metric.value}`}
                    className={cn(
                      'items-center rounded-lg px-1.5 py-3',
                      TILE_TINT_MAP[metric.tone]
                    )}>
                    <View
                      className={cn(
                        'mb-2 h-9 w-9 items-center justify-center rounded-full',
                        TILE_ICON_TINT_MAP[metric.tone]
                      )}>
                      <Ionicons name={metric.icon} size={16} color={colors.finance[metric.tone]} />
                    </View>
                    <Text
                      size="b2"
                      numberOfLines={1}
                      className={cn(
                        'font-extrabold tabular-nums',
                        TILE_VALUE_TEXT_MAP[metric.tone]
                      )}>
                      {metric.value}
                    </Text>
                    <Text
                      variant="muted"
                      size="c1"
                      numberOfLines={1}
                      className="mt-0.5 font-medium">
                      {metric.label}
                    </Text>
                  </AppPressable>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </AppModal>
  );
};

export const GroupOverviewSheet = memo(GroupOverviewSheetComponent);
