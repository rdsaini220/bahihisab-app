import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill } from '@/components/ui/atoms/StatusPill';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export type SettingsRowTone =
  'primary' | 'income' | 'expense' | 'investment' | 'loan' | 'settlement' | 'neutral';

const TONE_BG_CLASS: Record<SettingsRowTone, string> = {
  primary: 'bg-primary-soft',
  income: 'bg-income-soft',
  expense: 'bg-expense-soft',
  investment: 'bg-investment-soft',
  loan: 'bg-loan-soft',
  settlement: 'bg-settlement-soft',
  neutral: 'bg-muted',
};

interface SettingsSectionHeaderProps {
  title: string;
}

/** Matches the Transaction Feed month header identically in light and dark mode. */
export const SettingsSectionHeader = memo(({ title }: SettingsSectionHeaderProps) => (
  <View className="bg-muted/75 border-border/50 border-y px-4 py-2">
    <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
      {title}
    </Text>
  </View>
));

SettingsSectionHeader.displayName = 'SettingsSectionHeader';

export interface SettingsListRowProps {
  label: string;
  subLabel?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone?: SettingsRowTone;
  destructive?: boolean;
  disabled?: boolean;
  badgeLabel?: string;
  hideDisabledBadge?: boolean;
  showDivider?: boolean;
  onPress?: () => void;
}

/**
 * Full-bleed flat row aligned with `TransactionFeedCard` visual language:
 * `px-4 py-3.5 bg-card`, square-ish `h-10 w-10 rounded-sm` icon box, `b1`/`l1` text tokens,
 * and clean `border-border/35` bottom divider (omitted on last item in a section).
 */
export const SettingsListRow = memo(
  ({
    label,
    subLabel,
    icon,
    tone = 'neutral',
    destructive = false,
    disabled = false,
    badgeLabel,
    hideDisabledBadge = false,
    showDivider = true,
    onPress,
  }: SettingsListRowProps) => {
    const { colors, isDark } = useTheme();
    const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

    const resolvedTone: SettingsRowTone = destructive ? 'expense' : tone;
    const iconColorMap: Record<SettingsRowTone, string> = {
      primary: colors.primary,
      income: colors.finance.income,
      expense: colors.finance.expense,
      investment: colors.finance.investment,
      loan: colors.finance.loan,
      settlement: colors.finance.settlement,
      neutral: mutedHex,
    };

    const resolvedIconHex = iconColorMap[resolvedTone];

    return (
      <AppPressable
        onPress={onPress}
        disabled={disabled || !onPress}
        scaleFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={cn(
          'bg-card flex-row items-center px-4 py-3.5',
          showDivider && 'border-border/55 border-b',
          disabled && 'opacity-60'
        )}>
        <View
          className={cn(
            'mr-3.5 h-10 w-10 items-center justify-center rounded-sm',
            TONE_BG_CLASS[resolvedTone]
          )}>
          <Ionicons name={icon} size={19} color={resolvedIconHex} />
        </View>

        <View className="min-w-0 flex-1 pr-2">
          <Text
            size="b1"
            numberOfLines={1}
            className={cn('font-semibold', destructive ? 'text-expense' : 'text-foreground')}>
            {label}
          </Text>
          {subLabel && (
            <Text size="l1" variant="muted" numberOfLines={1} className="mt-0.5">
              {subLabel}
            </Text>
          )}
        </View>

        {badgeLabel ? (
          <StatusPill label={badgeLabel} tone="neutral" size="xs" />
        ) : disabled && !hideDisabledBadge ? (
          <StatusPill label="Soon" tone="neutral" size="xs" />
        ) : disabled ? null : (
          <Ionicons
            name="chevron-forward"
            size={16}
            color={destructive ? colors.error : mutedHex}
          />
        )}
      </AppPressable>
    );
  }
);

SettingsListRow.displayName = 'SettingsListRow';
