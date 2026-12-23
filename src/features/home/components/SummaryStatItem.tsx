import React, { memo } from 'react';
import { View, Pressable, StyleProp, ViewStyle } from 'react-native';
import { Text, TextSize, TextVariant } from '@/components/ui/atoms/Text';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ThemeIcon, ThemeIconShape, ThemeIconSize } from '@/components/ui/atoms/ThemeIcon';
import { formatNumber } from '@/utils/formatNumber';
import { cn } from '@/utils/cn';

export interface SummaryStatItemProps {
  /** Metric or transaction type (e.g. 'income', 'expense', 'investment', 'loan', 'friend', 'group') */
  type: string;
  /** Label describing the stat (e.g. 'Income', 'Expense', 'Investment', 'Loans & EMIs') */
  label: string;
  /** Numerical value to format and display */
  amount: number;
  /** Typography size token for label from design system (defaults to 'l2') */
  labelSize?: TextSize;
  /** Typography size token for amount from design system (defaults to 'p2') */
  amountSize?: TextSize;
  /** Optional typography variant for label */
  labelVariant?: TextVariant;
  /** Optional typography variant for amount */
  amountVariant?: TextVariant;
  /** Whether data is loading (renders skeleton placeholder) */
  isLoading?: boolean;
  /** Whether the amount is masked (e.g. when eye toggle is hidden) */
  isHidden?: boolean;
  /** Layout alignment: 'left' (icon first, text left-aligned) or 'right' (text right-aligned, icon last) */
  align?: 'left' | 'right';
  /** Currency symbol, defaults to '₹' */
  currency?: string;
  /** Decimal places for formatted number, defaults to 0 */
  decimals?: number;
  /** Visual theme context: 'inverse' (for gradient/dark card) or 'default' (for standard theme surface) */
  themeVariant?: 'inverse' | 'default';
  /** Icon size: 'sm' | 'md' | 'lg' | number (default 'sm') */
  iconSize?: ThemeIconSize;
  /** Icon shape: 'circle' | 'squircle' | 'rounded' (default 'rounded') */
  iconShape?: ThemeIconShape;
  /** Render solid glyph variant of the icon */
  solid?: boolean;
  /** Optional custom icon name override */
  icon?: string;
  iconBackgroundColor?: string;
  iconColor?: string;
  /** Callback fired when user taps the stat tile */
  onPress?: () => void;
  /** Container className override */
  className?: string;
  /** Container style override */
  style?: StyleProp<ViewStyle>;
  /** Accessibility label for screen readers */
  accessibilityLabel?: string;
  /** Layout orientation: 'horizontal' (default) or 'vertical' (centered icon on top, label, amount) */
  orientation?: 'horizontal' | 'vertical';
  /** Whether to show explicit '+' sign for positive numbers */
  showSign?: boolean;
  /** Custom className override for amount text (e.g. 'text-income', 'text-expense') */
  amountClassName?: string;
}

/**
 * Universal, theme-aware financial metric stat tile.
 * Renders consistent icon, label, amount, skeleton, and hidden balance states.
 * Uses standardized typography tokens (size="l2", size="p2") instead of arbitrary hardcoded text sizes.
 */
export const SummaryStatItem = memo<SummaryStatItemProps>(
  ({
    type,
    label,
    amount,
    labelSize = 'l2',
    amountSize = 'p2',
    labelVariant,
    amountVariant,
    isLoading = false,
    isHidden = false,
    align = 'left',
    currency = '₹',
    decimals = 0,
    themeVariant = 'inverse',
    iconSize = 'sm',
    iconShape = 'rounded',
    solid = false,
    icon,
    iconBackgroundColor,
    iconColor,
    onPress,
    className,
    style,
    accessibilityLabel,
    orientation = 'horizontal',
    showSign = false,
    amountClassName,
  }) => {
    const isVertical = orientation === 'vertical';
    const isRight = align === 'right';
    const isInverse = themeVariant === 'inverse';

    const safeAmount = Number(amount) || 0;
    const formattedAmount = isHidden
      ? `${currency} •••`
      : formatNumber(safeAmount, { currency, decimals, sign: showSign });

    const content = isVertical ? (
      <View
        style={style}
        className={cn('w-full min-w-0 items-center justify-center', className)}>
        <ThemeIcon
          type={type}
          icon={icon}
          size={iconSize}
          shape={iconShape}
          solid={solid}
          bgColor={iconBackgroundColor}
          iconColor={iconColor}
        />
        <Text
          size={labelSize}
          variant={isInverse ? undefined : (labelVariant ?? 'muted')}
          numberOfLines={1}
          className={cn(
            'mt-1.5 text-center font-medium',
            isInverse && 'text-secondary-foreground/75'
          )}>
          {label}
        </Text>
        <View
          className="relative mt-0.5 min-w-0 items-center justify-center"
          accessibilityElementsHidden={isLoading}
          importantForAccessibility={isLoading ? 'no-hide-descendants' : 'auto'}>
          <Text
            size={amountSize}
            variant={isInverse ? undefined : (amountVariant ?? 'default')}
            numberOfLines={1}
            className={cn(
              'text-center font-extrabold tracking-tight',
              amountClassName,
              isLoading && 'opacity-0',
              isInverse && !amountClassName && 'text-secondary-foreground'
            )}>
            {isLoading ? `${currency}00,000` : formattedAmount}
          </Text>
          {isLoading && (
            <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
              <Skeleton
                className={cn(
                  'h-4 w-14 max-w-full rounded',
                  isInverse ? 'bg-secondary-foreground/20' : 'bg-muted'
                )}
              />
            </View>
          )}
        </View>
      </View>
    ) : (
      <View
        style={style}
        className={cn('flex-row items-center gap-x-2', isRight && 'flex-row-reverse', className)}>
        <ThemeIcon
          type={type}
          icon={icon}
          size={iconSize}
          shape={iconShape}
          solid={solid}
          bgColor={iconBackgroundColor}
          iconColor={iconColor}
        />
        <View className={cn(isRight ? 'items-end' : 'items-start', 'min-w-0 shrink')}>
          <Text
            size={labelSize}
            variant={isInverse ? undefined : (labelVariant ?? 'muted')}
            numberOfLines={1}
            className={cn(
              'font-medium',
              isInverse && 'text-secondary-foreground/75',
              isRight && 'text-right'
            )}>
            {label}
          </Text>
          {/* Keep typography mounted so loading respects the same line height and font scaling. */}
          <View
            className="relative"
            accessibilityElementsHidden={isLoading}
            importantForAccessibility={isLoading ? 'no-hide-descendants' : 'auto'}>
            <Text
              size={amountSize}
              variant={isInverse ? undefined : (amountVariant ?? 'default')}
              numberOfLines={1}
              className={cn(
                'font-bold',
                amountClassName,
                isLoading && 'opacity-0',
                isInverse && !amountClassName && 'text-secondary-foreground',
                isRight && 'text-right'
              )}>
              {isLoading ? `${currency}00,000` : formattedAmount}
            </Text>
            {isLoading && (
              <View pointerEvents="none" className="absolute inset-0 justify-center">
                <Skeleton
                  className={cn(
                    'h-4 w-16 max-w-full rounded',
                    isInverse ? 'bg-secondary-foreground/20' : 'bg-muted'
                  )}
                />
              </View>
            )}
          </View>
        </View>
      </View>
    );

    if (onPress) {
      return (
        <Pressable
          onPress={onPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            accessibilityLabel || `${label}: ${isHidden ? 'hidden' : formattedAmount}`
          }
          className="active:scale-[0.98] active:opacity-70">
          {content}
        </Pressable>
      );
    }

    return content;
  }
);

SummaryStatItem.displayName = 'SummaryStatItem';
