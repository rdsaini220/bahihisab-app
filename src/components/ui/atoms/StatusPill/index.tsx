import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export type StatusPillTone =
  | 'primary'
  | 'income'
  | 'expense'
  | 'investment'
  | 'loan'
  | 'settlement'
  | 'group'
  | 'success'
  | 'warning'
  | 'error'
  | 'neutral';

export interface StatusPillProps {
  label: string;
  tone?: StatusPillTone;
  size?: 'xs' | 'sm';
  dot?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  className?: string;
  textClassName?: string;
}

const TONE_CONTAINER_MAP: Record<StatusPillTone, string> = {
  primary: 'bg-primary-soft border-primary/25',
  income: 'bg-income-soft border-income/25',
  expense: 'bg-expense-soft border-expense/25',
  investment: 'bg-investment-soft border-investment/25',
  loan: 'bg-loan-soft border-loan/25',
  settlement: 'bg-settlement-soft border-settlement/25',
  group: 'bg-group-soft border-group/25',
  success: 'bg-success-soft border-success/25',
  warning: 'bg-warning-soft border-warning/30',
  error: 'bg-error-soft border-error/25',
  neutral: 'bg-muted border-border/50',
};

const TONE_TEXT_MAP: Record<StatusPillTone, string> = {
  primary: 'text-primary',
  income: 'text-income',
  expense: 'text-expense',
  investment: 'text-investment',
  loan: 'text-loan',
  settlement: 'text-settlement',
  group: 'text-group',
  success: 'text-success',
  warning: 'text-loan',
  error: 'text-error',
  neutral: 'text-muted-foreground',
};

const TONE_DOT_MAP: Record<StatusPillTone, string> = {
  primary: 'bg-primary',
  income: 'bg-income',
  expense: 'bg-expense',
  investment: 'bg-investment',
  loan: 'bg-loan',
  settlement: 'bg-settlement',
  group: 'bg-group',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  neutral: 'bg-muted-foreground',
};

/**
 * Unified semantic pill backed by NativeWind v5 theme CSS tokens.
 */
const StatusPillComponent: React.FC<StatusPillProps> = ({
  label,
  tone = 'neutral',
  size = 'xs',
  dot = false,
  icon,
  className,
  textClassName,
}) => {
  const { colors, isDark } = useTheme();

  const iconHexMap: Record<StatusPillTone, string> = {
    primary: colors.primary,
    income: colors.finance.income,
    expense: colors.finance.expense,
    investment: colors.finance.investment,
    loan: colors.finance.loan,
    settlement: colors.finance.settlement,
    group: colors.finance.group,
    success: colors.success,
    warning: colors.finance.loan,
    error: colors.error,
    neutral: isDark ? colors.dark.mutedForeground : colors.mutedForeground,
  };

  return (
    <View
      className={cn(
        'flex-row items-center self-start rounded-full border',
        size === 'xs' ? 'px-2 py-0.5' : 'px-2.5 py-1',
        TONE_CONTAINER_MAP[tone],
        className
      )}>
      {dot && <View className={cn('mr-1.5 h-1.5 w-1.5 rounded-full', TONE_DOT_MAP[tone])} />}
      {icon && (
        <Ionicons
          name={icon}
          size={size === 'xs' ? 11 : 13}
          color={iconHexMap[tone]}
          style={{ marginRight: 4 }}
        />
      )}
      <Text
        size="l2"
        className={cn(
          'font-bold',
          size === 'xs' ? 'text-[10px]' : 'text-xs',
          TONE_TEXT_MAP[tone],
          textClassName
        )}>
        {label}
      </Text>
    </View>
  );
};

export const StatusPill = memo(StatusPillComponent);
