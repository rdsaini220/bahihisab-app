import React, { memo } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export type BottomDockActionTone = 'expense' | 'income' | 'investment' | 'settlement' | 'primary';

export interface BottomDockAction {
  key: string;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone: BottomDockActionTone;
  onPress: () => void;
  accessibilityLabel?: string;
}

export interface GroupBottomDockProps {
  summaryTitle: string;
  summarySubtitle: string;
  summaryAmount: string;
  summaryStatusLabel?: string;
  summaryTone: 'income' | 'expense' | 'primary' | 'neutral';
  onSummaryPress: () => void;
  actions: readonly BottomDockAction[];
}

const ACTION_STYLE_MAP: Record<BottomDockActionTone, { container: string; text: string }> = {
  expense: {
    container: 'bg-expense-soft border-expense/25',
    text: 'text-expense',
  },
  income: {
    container: 'bg-income-soft border-income/25',
    text: 'text-income',
  },
  investment: {
    container: 'bg-investment-soft border-investment/25',
    text: 'text-investment',
  },
  settlement: {
    container: 'bg-settlement-soft border-settlement/25',
    text: 'text-settlement',
  },
  primary: {
    container: 'bg-primary border-primary',
    text: 'text-primary-foreground',
  },
};

const SUMMARY_TEXT_MAP: Record<GroupBottomDockProps['summaryTone'], string> = {
  income: 'text-income',
  expense: 'text-expense',
  primary: 'text-primary',
  neutral: 'text-foreground',
};

const GroupBottomDockComponent: React.FC<GroupBottomDockProps> = ({
  summaryTitle,
  summarySubtitle,
  summaryAmount,
  summaryStatusLabel,
  summaryTone,
  onSummaryPress,
  actions,
}) => {
  const { colors, isDark } = useTheme();
  const cardBg = isDark ? colors.dark.card : colors.card;
  const chevronHex = isDark ? colors.dark.foreground : colors.foreground;

  const summaryAccentColor =
    summaryTone === 'income'
      ? colors.finance.income
      : summaryTone === 'expense'
        ? colors.finance.expense
        : colors.primary;

  const gradientColors: [string, string, string] = [
    `${summaryAccentColor}${isDark ? '14' : '12'}`,
    `${summaryAccentColor}${isDark ? '0E' : '0A'}`,
    `${summaryAccentColor}${isDark ? '22' : '1A'}`,
  ];

  const actionIconHexMap: Record<BottomDockActionTone, string> = {
    expense: colors.finance.expense,
    income: colors.finance.income,
    investment: colors.finance.investment,
    settlement: colors.finance.settlement,
    primary: colors.white,
  };

  return (
    <ScreenFooter variant="card" withBorder paddingBottomExtra={2} className="pt-2.5">
      <View
        style={{ backgroundColor: cardBg }}
        className="border-border/35 mb-2.5 overflow-hidden rounded-lg border">
        <AppPressable
          onPress={onSummaryPress}
          haptic="selection"
          clipOverflow
          accessibilityRole="button"
          accessibilityLabel={`${summaryTitle}: ${summaryAmount}. ${summarySubtitle}`}>
          <LinearGradient
            colors={gradientColors}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0.2 }}
            end={{ x: 1, y: 0.85 }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 11,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'relative',
              overflow: 'hidden',
            }}>
            <View
              pointerEvents="none"
              style={{ position: 'absolute', inset: 0 }}
              accessible={false}>
              <Svg width="100%" height="100%" viewBox="0 0 360 72" preserveAspectRatio="none">
                <Path
                  d="M0 72 Q60 44 125 60 T250 48 T360 36 L360 72 Z"
                  fill={summaryAccentColor}
                  opacity={isDark ? 0.09 : 0.07}
                />
                <Path
                  d="M150 72 Q220 30 295 52 T360 28 L360 72 Z"
                  fill={summaryAccentColor}
                  opacity={isDark ? 0.12 : 0.09}
                />
              </Svg>
            </View>

            <View className="z-10 flex-1 flex-row items-center pr-3">
              <View className="bg-card mr-3 h-10 w-10 items-center justify-center rounded-full shadow-xs">
                <MaterialCommunityIcons
                  name="circle-multiple-outline"
                  size={20}
                  color={summaryAccentColor}
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text variant="default" size="b1" numberOfLines={1} className="font-bold">
                  {summaryTitle}
                </Text>
                <Text variant="muted" size="l1" numberOfLines={1}>
                  {summarySubtitle}
                </Text>
              </View>
            </View>

            <View className="z-10 shrink-0 flex-row items-center">
              <View className="items-end">
                <Text
                  size="s2"
                  numberOfLines={1}
                  className={cn('font-extrabold', SUMMARY_TEXT_MAP[summaryTone])}>
                  {summaryAmount}
                </Text>
                {!!summaryStatusLabel && (
                  <Text size="l2" className={cn('font-semibold', SUMMARY_TEXT_MAP[summaryTone])}>
                    {summaryStatusLabel}
                  </Text>
                )}
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={chevronHex}
                style={{ marginLeft: 8 }}
              />
            </View>
          </LinearGradient>
        </AppPressable>
      </View>

      <View className="flex-row gap-2">
        {actions.map((action) => {
          const styleTokens = ACTION_STYLE_MAP[action.tone];
          return (
            <View key={action.key} className="bg-card flex-1 overflow-hidden rounded-md">
              <AppPressable
                onPress={action.onPress}
                haptic="light"
                clipOverflow
                accessibilityRole="button"
                accessibilityLabel={action.accessibilityLabel || action.label}
                className={cn(
                  'h-11 flex-row items-center justify-center rounded-md border px-2.5',
                  styleTokens.container
                )}>
                <Ionicons
                  name={action.icon}
                  size={16}
                  color={actionIconHexMap[action.tone]}
                  style={{ marginRight: 4 }}
                />
                <Text size="p2" numberOfLines={1} className={cn('font-bold', styleTokens.text)}>
                  {action.label}
                </Text>
              </AppPressable>
            </View>
          );
        })}
      </View>
    </ScreenFooter>
  );
};

export const GroupBottomDock = memo(GroupBottomDockComponent);
