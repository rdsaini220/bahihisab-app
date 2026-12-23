import React from 'react';
import { View, ViewProps } from 'react-native';
import { useBottomSafePadding } from '@/core/hooks/useBottomSafePadding';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { Button, ButtonProps } from '@/components/ui/atoms/Button';
import { cn } from '@/utils/cn';

export interface ScreenFooterProps extends ViewProps {
  children: React.ReactNode;
  /** If true, adds a subtle top border (default: true) */
  withBorder?: boolean;
  /** Background variant: 'background' (default) | 'card' | 'transparent' */
  variant?: 'background' | 'card' | 'transparent';
  className?: string;
  horizontalPadding?: number;
  paddingBottomExtra?: number;
}

/**
 * ScreenFooter — Unified container for fixed bottom action buttons across the app.
 * Provides consistent horizontal padding (SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL),
 * top breathing room (pt-3), and automatic safe area bottom padding.
 * Seamlessly covers the safe area without showing gaps.
 */
export const ScreenFooter: React.FC<ScreenFooterProps> = ({
  children,
  withBorder = true,
  variant = 'background',
  className,
  horizontalPadding = SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL,
  paddingBottomExtra = 0,
  style,
  ...props
}) => {
  const bottomPadding = useBottomSafePadding();

  const variantClass = {
    background: 'bg-background',
    card: 'bg-card',
    transparent: 'bg-transparent',
  }[variant];

  return (
    <View
      className={cn(
        'w-full pt-3',
        variantClass,
        withBorder && 'border-border/40 border-t',
        className
      )}
      style={[
        style,
        {
          paddingHorizontal: horizontalPadding,
          paddingBottom: bottomPadding + paddingBottomExtra,
        },
      ]}
      {...props}>
      {children}
    </View>
  );
};

export interface FooterActionConfig {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonProps['variant'];
  icon?: React.ReactNode;
}

export interface DualActionFooterProps extends Omit<ScreenFooterProps, 'children'> {
  primaryAction: FooterActionConfig;
  secondaryAction?: FooterActionConfig;
  direction?: 'row' | 'column';
}

/**
 * DualActionFooter — Standardized sticky bottom action bar supporting a primary CTA
 * with an optional secondary action (row or stacked column layout).
 */
export const DualActionFooter: React.FC<DualActionFooterProps> = ({
  primaryAction,
  secondaryAction,
  direction = 'row',
  ...footerProps
}) => {
  return (
    <ScreenFooter {...footerProps}>
      <View
        className={cn(direction === 'row' ? 'flex-row items-center gap-3' : 'flex-col gap-2.5')}>
        {secondaryAction && (
          <Button
            label={secondaryAction.label}
            variant={secondaryAction.variant || 'outline'}
            onPress={secondaryAction.onPress}
            loading={secondaryAction.loading}
            disabled={secondaryAction.disabled}
            icon={secondaryAction.icon}
            className={direction === 'row' ? 'flex-1' : 'w-full'}
          />
        )}
        <Button
          label={primaryAction.label}
          variant={primaryAction.variant || 'primary'}
          onPress={primaryAction.onPress}
          loading={primaryAction.loading}
          disabled={primaryAction.disabled}
          icon={primaryAction.icon}
          className={secondaryAction && direction === 'row' ? 'flex-1' : 'w-full'}
        />
      </View>
    </ScreenFooter>
  );
};
