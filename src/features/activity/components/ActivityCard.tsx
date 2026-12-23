import React, { memo } from 'react';
import { View } from 'react-native';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { CategoryIconGlyph } from '@/features/group-details/components/common/CategoryIcon';
import { NotificationItem } from '@/types/notifications';
import { cn } from '@/utils/cn';
import {
  formatTimeLabel,
  getAmountTextColor,
  getNotifAmount,
  getNotifConfig,
  isSystemNotification,
  parseNotificationMetadata,
} from '../utils/activityHelper';

interface ActivityCardProps {
  notification: NotificationItem;
  currentUserId?: string;
  onPress: (notification: NotificationItem) => void;
  isLast?: boolean;
}

/**
 * Full-bleed flat notification row aligned with `TransactionFeedCard`:
 * `px-4 py-3.5 bg-card`, `40px` circular soft icon, `b1`/`l1`/`l2` tokens,
 * cached metadata parsing (zero repeated JSON.parse), and clean bottom divider.
 */
export const ActivityCard = memo(
  ({ notification, currentUserId, onPress, isLast = false }: ActivityCardProps) => {
    const meta = parseNotificationMetadata(notification);
    const config = getNotifConfig(notification, currentUserId, meta);
    const amount = getNotifAmount(notification.metadata, meta);
    const amountColorClass = getAmountTextColor(notification, currentUserId, meta);
    const isUnread = notification.read_at === null;
    const isDeleted = notification.type === 'TRANSACTION_DELETED';
    const isSystemNotif = isSystemNotification(notification, meta);

    const actorLabel = notification.actor
      ? currentUserId && currentUserId === notification.actor.id
        ? 'You'
        : notification.actor_name || notification.actor.name
      : null;

    const hasDistinctTitle = Boolean(
      notification.title &&
      notification.title.trim() !== '' &&
      notification.title.trim().toLowerCase() !== notification.message.trim().toLowerCase()
    );

    const titleLine = hasDistinctTitle ? notification.title : notification.message;
    const secondaryLine = hasDistinctTitle ? notification.message : null;
    const timeLabel = formatTimeLabel(notification.created_at);
    const metaLine = !isSystemNotif && actorLabel ? `${actorLabel} • ${timeLabel}` : timeLabel;

    return (
      <AppPressable
        onPress={() => onPress(notification)}
        scaleFeedback={false}
        accessibilityRole="button"
        accessibilityLabel={titleLine}
        className={cn(
          'bg-card flex-row items-start px-4 py-3.5',
          !isLast && 'border-border/55 border-b'
        )}>
        <View className="relative mt-0.5 mr-3.5 shrink-0">
          <View className={cn('h-10 w-10 items-center justify-center rounded-full', config.iconBg)}>
            <CategoryIconGlyph
              icon={config.icon}
              iconType={config.iconType || 'Ionicons'}
              color={config.hexColor}
              size={19}
            />
          </View>
          {isUnread && (
            <View className="bg-primary border-card absolute top-0 right-0 h-2.5 w-2.5 rounded-full border" />
          )}
        </View>

        <View className="min-w-0 flex-1">
          <View className="flex-row items-start justify-between gap-x-3">
            <Text
              size="b1"
              numberOfLines={hasDistinctTitle ? 1 : 2}
              className={cn(
                'min-w-0 flex-1',
                isUnread ? 'text-foreground font-bold' : 'text-foreground font-semibold'
              )}>
              {titleLine}
            </Text>

            {amount && (
              <Text
                size="b1"
                numberOfLines={1}
                className={cn(
                  'shrink-0 font-bold',
                  amountColorClass,
                  isDeleted && 'line-through opacity-50'
                )}>
                {amount}
              </Text>
            )}
          </View>

          {secondaryLine && (
            <Text size="l1" variant="muted" numberOfLines={2} className="mt-0.5">
              {secondaryLine}
            </Text>
          )}

          <View className="mt-1.5 flex-row items-center gap-x-2">
            {isSystemNotif && (
              <View className={cn('rounded-sm px-1.5 py-0.5', config.iconBg)}>
                <Text size="l2" className={cn('font-bold', config.iconText)}>
                  {config.label || 'Update'}
                </Text>
              </View>
            )}
            <Text size="l2" variant="muted" numberOfLines={1}>
              {metaLine}
            </Text>
          </View>
        </View>
      </AppPressable>
    );
  }
);

ActivityCard.displayName = 'ActivityCard';
