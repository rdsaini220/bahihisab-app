import React, { memo } from 'react';
import { Image, ImageSourcePropType, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill, StatusPillTone } from '@/components/ui/atoms/StatusPill';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export interface MenuRowProps {
  label: string;
  subLabel?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  imageIcon?: ImageSourcePropType;
  tone?: StatusPillTone;
  /** Optional NativeWind override classes (backward compatible with feature menus) */
  iconClassName?: string;
  bgClassName?: string;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  badgeLabel?: string;
  badgeTone?: StatusPillTone;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  className?: string;
}

const TONE_ICON_BG: Record<StatusPillTone, string> = {
  primary: 'bg-primary-soft',
  income: 'bg-income-soft',
  expense: 'bg-expense-soft',
  investment: 'bg-investment-soft',
  loan: 'bg-loan-soft',
  settlement: 'bg-settlement-soft',
  group: 'bg-group-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  error: 'bg-error-soft',
  neutral: 'bg-muted',
};

const MenuRowComponent: React.FC<MenuRowProps> = ({
  label,
  subLabel,
  icon,
  imageIcon,
  tone = 'primary',
  iconClassName,
  bgClassName,
  onPress,
  disabled = false,
  destructive = false,
  badgeLabel,
  badgeTone = 'neutral',
  trailing,
  showChevron = true,
  className,
}) => {
  const { colors, isDark } = useTheme();
  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const foregroundHex = isDark ? colors.dark.foreground : colors.foreground;

  const toneHexMap: Record<StatusPillTone, string> = {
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
    neutral: foregroundHex,
  };

  const resolvedTone: StatusPillTone = destructive ? 'error' : tone;
  const resolvedIconHex = destructive
    ? colors.error
    : iconClassName === 'text-muted-foreground'
      ? mutedHex
      : toneHexMap[resolvedTone];

  const rowContent = (
    <View
      className={cn('flex-row items-center justify-between rounded-2xl px-3 py-3.5', className)}>
      <View className="mr-3 flex-1 flex-row items-center">
        <View
          className={cn(
            'mr-4 h-11 w-11 items-center justify-center rounded-2xl',
            bgClassName || TONE_ICON_BG[resolvedTone]
          )}>
          {imageIcon ? (
            <Image
              source={imageIcon}
              style={{ width: 24, height: 24, tintColor: resolvedIconHex }}
              resizeMode="contain"
            />
          ) : icon ? (
            <Ionicons name={icon} size={22} color={resolvedIconHex} className={iconClassName} />
          ) : null}
        </View>
        <View className="flex-1">
          <Text
            variant={destructive ? 'error' : 'default'}
            size="p2"
            className={cn('font-bold', destructive ? 'text-error' : 'text-foreground')}>
            {label}
          </Text>
          {subLabel && (
            <Text variant="muted" size="p2" className="mt-0.5 text-xs">
              {subLabel}
            </Text>
          )}
        </View>
      </View>

      <View className="flex-row items-center gap-x-2">
        {trailing}
        {badgeLabel ? (
          <StatusPill label={badgeLabel} tone={badgeTone} size="xs" />
        ) : disabled ? (
          <StatusPill label="Soon" tone="neutral" size="xs" />
        ) : !trailing && showChevron ? (
          <Ionicons
            name="chevron-forward"
            size={18}
            color={destructive ? colors.error : mutedHex}
          />
        ) : null}
      </View>
    </View>
  );

  if (!onPress && !disabled) {
    return rowContent;
  }

  return (
    <AppPressable
      onPress={onPress}
      disabled={disabled || !onPress}
      scaleFeedback={false}
      className={cn('active:bg-muted/40 rounded-2xl', disabled && 'opacity-60')}>
      {rowContent}
    </AppPressable>
  );
};

export const MenuRow = memo(MenuRowComponent);

export interface SettingsSectionCardProps {
  title?: string;
  items?: MenuRowProps[];
  children?: React.ReactNode;
  dividers?: boolean;
  className?: string;
  cardClassName?: string;
}

/**
 * Reusable theme-token container card wrapping a list of `MenuRow` items with crisp dividers.
 */
export const SettingsSectionCard: React.FC<SettingsSectionCardProps> = ({
  title,
  items,
  children,
  dividers = true,
  className,
  cardClassName,
}) => (
  <View className={cn('py-2', className)}>
    {title && (
      <Text
        variant="muted"
        size="l2"
        className="mb-2.5 ml-1 text-xs font-bold tracking-wider uppercase">
        {title}
      </Text>
    )}
    <View
      className={cn(
        'border-border/40 bg-card overflow-hidden rounded-2xl border p-1.5 shadow-xs',
        cardClassName
      )}>
      {items
        ? items.map((item, index) => (
            <React.Fragment key={item.label}>
              <MenuRow {...item} />
              {dividers && index < items.length - 1 && <View className="bg-border/20 mx-3 h-px" />}
            </React.Fragment>
          ))
        : children}
    </View>
  </View>
);
