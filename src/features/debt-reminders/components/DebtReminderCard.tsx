import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { differenceInCalendarDays, format, startOfDay } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill, StatusPillTone } from '@/components/ui/atoms/StatusPill';
import { formatCurrency } from '@/utils/currency';
import { DebtReminder } from '../types/debtReminder.types';
import { useTheme } from '@/core/hooks/useTheme';
import { useUIStore } from '@/core/store/ui.store';
import { cn } from '@/utils/cn';

interface DebtReminderCardProps {
  item: DebtReminder;
  myId?: string;
  onMarkStatus?: (reminder: DebtReminder, actionText: string) => void;
  onDelete?: (reminderId: string) => void;
  onCardPress?: (
    groupId: string,
    groupName?: string,
    displayTitle?: string,
    meta?: { friendName?: string; friendId?: string }
  ) => void;
  variant?: 'card' | 'flat';
  showDivider?: boolean;
  className?: string;
}

interface UrgencyBadgeInfo {
  label: string;
  tone: StatusPillTone;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  dot?: boolean;
  isOverdue: boolean;
}

function getUrgencyBadge(item: DebtReminder): UrgencyBadgeInfo {
  if (item.status === 'PAID') {
    return {
      label: 'Settled',
      tone: 'income',
      icon: 'checkmark-circle',
      isOverdue: false,
    };
  }

  const rawDate = item.due_date || item.reminder_date;
  const parsed = rawDate ? new Date(rawDate) : null;
  const validDate = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;

  if (!validDate) {
    const isOverdue = Boolean(item.is_overdue || item.status === 'OVERDUE');
    return isOverdue
      ? { label: 'Overdue', tone: 'expense', icon: 'alert-circle', isOverdue: true }
      : { label: 'Pending', tone: 'loan', dot: true, isOverdue: false };
  }

  const daysDiff = differenceInCalendarDays(startOfDay(validDate), startOfDay(new Date()));
  const isOverdue = Boolean(item.is_overdue || item.status === 'OVERDUE' || daysDiff < 0);

  if (isOverdue) {
    const overdueDays = Math.abs(daysDiff);
    return {
      label: overdueDays > 0 ? `${overdueDays}d overdue` : 'Overdue',
      tone: 'expense',
      icon: 'alert-circle',
      isOverdue: true,
    };
  }

  if (daysDiff === 0) {
    return {
      label: 'Due today',
      tone: 'loan',
      dot: true,
      isOverdue: false,
    };
  }

  if (daysDiff === 1) {
    return {
      label: 'Due tomorrow',
      tone: 'loan',
      isOverdue: false,
    };
  }

  return {
    label: `In ${daysDiff}d`,
    tone: 'neutral',
    isOverdue: false,
  };
}

export const DebtReminderCard = memo(
  ({
    item,
    myId,
    onMarkStatus,
    onDelete,
    onCardPress,
    variant = 'card',
    showDivider = true,
    className = '',
  }: DebtReminderCardProps) => {
    const { colors, isDark } = useTheme();
    const isBalanceHidden = useUIStore((s) => s.isBalanceHidden);

    const isDenaHai = String(item.from_user_id) === String(myId);
    const isLenaHai = String(item.to_user_id) === String(myId);

    const debtorName = isDenaHai ? 'You' : item.from_user_name || item.from_user?.name || 'Member';
    const creditorName = isLenaHai ? 'You' : item.to_user_name || item.to_user?.name || 'Member';
    const isFriendGroup = item.group_name?.includes('&') ?? false;
    const contextPrefix = item.group_name
      ? isFriendGroup
        ? 'Friend · '
        : `${item.group_name} · `
      : '';

    const markPaidLabel = isDenaHai ? 'Mark as paid' : 'Mark as received';

    const isPaid = item.status === 'PAID';
    const urgency = getUrgencyBadge(item);

    let titleText = '';
    let directionLabel = '';

    if (isDenaHai) {
      titleText = `Pay to ${creditorName}`;
      directionLabel = isPaid ? 'You Paid' : 'You Pay';
    } else if (isLenaHai) {
      titleText = `Collect from ${debtorName}`;
      directionLabel = isPaid ? 'You Got' : 'You Get';
    } else {
      titleText = `${debtorName} owes ${creditorName}`;
      directionLabel = isPaid ? 'Settled' : 'Settlement';
    }

    let formattedDate = 'Due soon';
    try {
      const rawDate = item.due_date || item.reminder_date;
      if (rawDate) {
        const dt = new Date(rawDate);
        if (!Number.isNaN(dt.getTime())) {
          formattedDate = format(dt, 'dd MMM yyyy');
        }
      }
    } catch {
      formattedDate = 'Due soon';
    }

    const directionColorClass = isLenaHai
      ? 'text-income'
      : isDenaHai
        ? 'text-expense'
        : 'text-foreground';

    const sublabelColorClass = isLenaHai
      ? 'text-income'
      : isDenaHai
        ? 'text-expense'
        : 'text-muted-foreground';

    const iconBgClass = urgency.isOverdue
      ? 'bg-expense-soft'
      : isLenaHai
        ? 'bg-income-soft'
        : isDenaHai
          ? 'bg-expense-soft'
          : 'bg-muted';

    const mutedIconColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

    const iconColor = urgency.isOverdue
      ? colors.finance.expense
      : isLenaHai
        ? colors.finance.income
        : isDenaHai
          ? colors.finance.expense
          : mutedIconColor;

    const formattedAmount = isBalanceHidden ? '₹ ••••••' : formatCurrency(Number(item.amount) || 0);

    const handleCardPress = () => {
      if (!onCardPress) return;
      const grpId = item.group_id;
      if (grpId) {
        const otherPersonName = isDenaHai ? creditorName : debtorName;
        const otherPersonId = isDenaHai ? item.to_user_id : item.from_user_id;
        const displayTitle = isFriendGroup ? `${otherPersonName} Reminders` : undefined;
        try {
          Haptics.selectionAsync();
        } catch {
          // fallback
        }
        onCardPress(grpId, item.group_name || undefined, displayTitle, {
          friendName: otherPersonName,
          friendId: otherPersonId,
        });
      }
    };

    const handleMarkPress = () => {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // fallback
      }
      onMarkStatus?.(item, markPaidLabel);
    };

    const handleDeletePress = () => {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // fallback
      }
      onDelete?.(item.id);
    };

    // Overdue reminders are still actionable — allow marking as paid/received!
    const showMarkButton =
      (item.status === 'PENDING' || item.status === 'OVERDUE') && Boolean(onMarkStatus);
    const showDeleteButton = Boolean(onDelete);
    const isInteractive = Boolean(onCardPress && item.group_id);
    const isFlat = variant === 'flat';

    const topRowContent = (
      <View className="flex-row items-start gap-x-3">
        <View
          className={cn('mt-0.5 h-10 w-10 items-center justify-center rounded-full', iconBgClass)}>
          <MaterialCommunityIcons name="currency-inr" size={19} color={iconColor} />
        </View>

        <View className="min-w-0 flex-1">
          <View className="flex-row items-start justify-between gap-x-3">
            <Text
              size="b1"
              numberOfLines={1}
              className="text-foreground min-w-0 flex-1 font-semibold">
              {titleText}
            </Text>
            <Text
              size="b1"
              numberOfLines={1}
              className={cn('shrink-0 font-bold', directionColorClass)}>
              {formattedAmount}
            </Text>
          </View>

          <View className="mt-1 flex-row items-center justify-between gap-x-2">
            <Text size="l1" variant="muted" numberOfLines={1} className="min-w-0 flex-1">
              {contextPrefix}
              {formattedDate}
            </Text>
            <Text
              size="l1"
              numberOfLines={1}
              className={cn('shrink-0 font-medium', sublabelColorClass)}>
              {directionLabel}
            </Text>
          </View>

          <View className="mt-1.5 flex-row items-center">
            <StatusPill
              label={urgency.label}
              tone={urgency.tone}
              icon={urgency.icon}
              dot={urgency.dot}
              size="xs"
            />
          </View>
        </View>
      </View>
    );

    return (
      <View
        className={cn(
          'bg-card',
          isFlat
            ? cn('px-4 py-3.5', showDivider && 'border-border/55 border-b')
            : cn(
                'mb-3 rounded-lg border p-3.5',
                urgency.isOverdue ? 'border-expense/35' : 'border-border'
              ),
          className
        )}>
        {isInteractive ? (
          <AppPressable onPress={handleCardPress} scaleFeedback={false} haptic={false}>
            {topRowContent}
          </AppPressable>
        ) : (
          topRowContent
        )}

        {/* Bottom Actions Row: Mark Button + Delete Button */}
        {(showMarkButton || showDeleteButton) && (
          <View
            className={cn(
              'mt-3 flex-row items-center gap-x-2',
              !isFlat && 'border-border/50 border-t pt-2.5',
              !showMarkButton && 'justify-end'
            )}>
            {showMarkButton && (
              <AppPressable
                onPress={handleMarkPress}
                hitSlop={4}
                haptic={false}
                accessibilityRole="button"
                accessibilityLabel={markPaidLabel}
                className="bg-income-soft h-9 flex-1 flex-row items-center justify-center gap-x-1.5 rounded-lg px-3">
                <Ionicons name="checkmark-circle" size={15} color={colors.finance.income} />
                <Text size="l1" className="text-income font-semibold">
                  {markPaidLabel}
                </Text>
              </AppPressable>
            )}

            {showDeleteButton && (
              <AppPressable
                onPress={handleDeletePress}
                hitSlop={4}
                haptic={false}
                accessibilityRole="button"
                accessibilityLabel="Delete reminder"
                className={cn(
                  'bg-expense-soft h-9 w-9 items-center justify-center rounded-lg',
                  !showMarkButton && 'ml-auto'
                )}>
                <Ionicons name="trash-outline" size={15} color={colors.finance.expense} />
              </AppPressable>
            )}
          </View>
        )}
      </View>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.item.id === nextProps.item.id &&
      prevProps.item.status === nextProps.item.status &&
      prevProps.item.is_overdue === nextProps.item.is_overdue &&
      prevProps.item.amount === nextProps.item.amount &&
      prevProps.item.settled_amount === nextProps.item.settled_amount &&
      prevProps.item.due_date === nextProps.item.due_date &&
      prevProps.item.reminder_date === nextProps.item.reminder_date &&
      prevProps.item.group_name === nextProps.item.group_name &&
      prevProps.item.from_user_name === nextProps.item.from_user_name &&
      prevProps.item.to_user_name === nextProps.item.to_user_name &&
      prevProps.myId === nextProps.myId &&
      prevProps.className === nextProps.className &&
      prevProps.onMarkStatus === nextProps.onMarkStatus &&
      prevProps.onDelete === nextProps.onDelete &&
      prevProps.onCardPress === nextProps.onCardPress &&
      prevProps.variant === nextProps.variant &&
      prevProps.showDivider === nextProps.showDivider
    );
  }
);

DebtReminderCard.displayName = 'DebtReminderCard';
