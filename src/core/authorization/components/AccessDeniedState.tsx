import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { getPermissionFallback } from '../constants/fallbacks';
import type { PermissionCode } from '../constants/permissions';

interface AccessDeniedStateProps {
  /** Optional permission code to automatically show a friendly localized message. */
  permission?: PermissionCode;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Friendly, non-technical empty/restricted state shown when a staff member
 * lacks access to a screen or tab (replaces scary red 403 error boxes & raw permission keys).
 */
export const AccessDeniedState: React.FC<AccessDeniedStateProps> = memo(
  ({
    permission,
    title,
    description,
    actionLabel,
    onAction,
    compact = false,
    className,
  }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    // Subscribe to language changes via t() while falling back cleanly to i18n-backed defaults
    const defaults = getPermissionFallback(permission);
    const resolvedTitle = title ?? defaults.title;
    const resolvedDesc = description ?? defaults.message;
    const resolvedAction = actionLabel === 'Wapas Jayein' ? t('authorization.goBack') : actionLabel;

    return (
      <View
        className={cn(
          'items-center justify-center rounded-3xl border border-border bg-card px-6',
          compact ? 'py-7' : 'py-10',
          className
        )}>
        <View className="mb-3.5 h-14 w-14 items-center justify-center rounded-2xl border border-warning/30 bg-warning-soft">
          <Ionicons name="lock-closed-outline" size={26} color={colors.warningDark} />
        </View>
        <Text size={compact ? 'p1' : 's2'} className="text-center font-bold text-foreground">
          {resolvedTitle}
        </Text>
        <Text size="c1" variant="muted" className="mt-1.5 max-w-xs text-center leading-5">
          {resolvedDesc}
        </Text>
        {resolvedAction && onAction ? (
          <Button
            label={resolvedAction}
            variant="secondary"
            onPress={onAction}
            className="mt-5 min-w-36 rounded-full px-6"
          />
        ) : null}
      </View>
    );
  }
);

AccessDeniedState.displayName = 'AccessDeniedState';
