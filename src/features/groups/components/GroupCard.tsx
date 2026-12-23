import React, { memo, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Text } from '@/components/ui/atoms/Text';
import { GROUP_ICONS } from '@/core/constants/ledgerConfig';
import { colors, financeColors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';
import { getContactDisplayName } from '@/utils/contactHelper';
import { GroupItem, GroupType } from '../types';
import { getGroupCardDisplayInfo } from '../utils/groupCardHelper';

interface GroupCardProps {
  item: GroupItem;
  onPress?: () => void;
  onSelect?: (item: GroupItem) => void;
  /** When false, hides the inset bottom divider (e.g. last row or when using `ItemSeparatorComponent`). */
  isLast?: boolean;
  /** Explicit override for the WhatsApp-style inset bottom divider. */
  showDivider?: boolean;
  className?: string;
}

// Shared config — also used by SelectionItemCell
export const GROUP_TYPE_CONFIG: Record<
  string,
  { icon: string; bg: string; text: string; color: string; label: string }
> = {
  [GroupType.SHARED]: {
    icon: GROUP_ICONS.SHARED || 'people-outline',
    bg: 'bg-primary-soft',
    text: 'text-primary',
    color: financeColors.settlement,
    label: 'Group',
  },
  [GroupType.FRIEND]: {
    icon: GROUP_ICONS.FRIEND,
    bg: 'bg-friend-soft',
    text: 'text-friend',
    color: financeColors.friend,
    label: 'Friend',
  },
};

const DEFAULT_GROUP_CONFIG = {
  icon: 'people-outline',
  bg: 'bg-primary-soft',
  text: 'text-primary',
  color: colors.primary,
  label: 'Group',
};

// Global lock to prevent tapping multiple different cards simultaneously
let globalNavLock = false;

/**
 * Lightweight WhatsApp / Google Pay style flat ledger row:
 * full-bleed `bg-card`, `48px` circular avatar, inset hairline divider under the text column,
 * zero `useTheme` context reads, and no accidental `onPressIn` network prefetch on scroll.
 */
export const GroupCard = memo(
  ({ item, onPress, onSelect, isLast = false, showDivider, className }: GroupCardProps) => {
    const handlePress = useCallback(() => {
      if (globalNavLock) return;
      globalNavLock = true;

      if (onSelect) onSelect(item);
      else onPress?.();

      setTimeout(() => {
        globalNavLock = false;
      }, 500);
    }, [item, onPress, onSelect]);

    const config = GROUP_TYPE_CONFIG[item.group_type] || DEFAULT_GROUP_CONFIG;
    const { balanceText, balanceClass, amountColorClass, amountLabel } =
      getGroupCardDisplayInfo(item);

    const displayName = useMemo(() => {
      const rawTitle = item.display_title || item.name;
      if (item.group_type === GroupType.FRIEND) {
        const phone = item.friend_phone || item.display_subtitle;
        return getContactDisplayName(phone, rawTitle);
      }
      return rawTitle;
    }, [item.display_title, item.name, item.group_type, item.friend_phone, item.display_subtitle]);

    const memberSubtitle = useMemo(() => {
      if (item.group_type === GroupType.FRIEND) {
        return item.display_subtitle || item.friend_phone || 'Friend';
      }
      const count = item.total_members ?? 1;
      return count <= 1 ? 'Personal book' : `${count} members`;
    }, [item.group_type, item.display_subtitle, item.friend_phone, item.total_members]);

    const hasDivider = showDivider ?? !isLast;

    return (
      <AppPressable
        onPress={handlePress}
        scaleFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={displayName}
        className={cn('bg-card flex-row items-center px-4', className)}>
        <View className="mr-3.5 shrink-0 py-3">
          <Avatar
            source={item.avatar?.url}
            name={displayName}
            size="lg"
            className="bg-muted"
            fallbackBg={config.bg}
            fallbackTextColor={config.text}
            initialsLength={1}
          />
        </View>

        <View
          className={cn(
            'min-w-0 flex-1 flex-row items-center justify-between gap-x-3 py-3.5',
            hasDivider && 'border-border/55 border-b'
          )}>
          <View className="min-w-0 flex-1 justify-center">
            <Text size="b1" className="text-foreground font-semibold" numberOfLines={1}>
              {displayName}
            </Text>
            <Text size="l1" variant="muted" className="mt-0.5" numberOfLines={1}>
              {memberSubtitle}
            </Text>
          </View>

          <View className="shrink-0 items-end justify-center">
            <Text
              size="b1"
              numberOfLines={1}
              className={cn('font-bold tabular-nums', amountColorClass)}>
              {amountLabel}
            </Text>
            <Text size="l2" numberOfLines={1} className={cn('mt-0.5 font-medium', balanceClass)}>
              {balanceText}
            </Text>
          </View>
        </View>
      </AppPressable>
    );
  }
);

GroupCard.displayName = 'GroupCard';
