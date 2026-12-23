import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { useTheme } from '@/core/hooks/useTheme';
import { financeColors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';
import { SelectedContextType } from '../types';

interface TransactionContextCardProps {
  selectedContext: SelectedContextType | null;
  contextDisplay: { name: string; avatar?: string; phone?: string };
  disabled?: boolean;
  memberCount?: number;
  hasError?: boolean;
  onPress: () => void;
  onClear?: () => void;
}

/** Formats phone number for clean readability, e.g. "+91 79768 45951" */
const formatPhoneNumber = (phone?: string) => {
  if (!phone) return '';
  const trimmed = phone.trim();
  if (trimmed.startsWith('+91') && trimmed.length === 13) {
    return `+91 ${trimmed.slice(3, 8)} ${trimmed.slice(8)}`;
  }
  if (/^\d{10}$/.test(trimmed)) {
    return `${trimmed.slice(0, 5)} ${trimmed.slice(5)}`;
  }
  return trimmed;
};

export const TransactionContextCard: React.FC<TransactionContextCardProps> = ({
  selectedContext,
  contextDisplay,
  disabled = false,
  memberCount,
  hasError = false,
  onPress,
  onClear,
}) => {
  const { colors } = useTheme();

  const isPersonal = !selectedContext;
  const isFriend = selectedContext
    ? !('group_type' in selectedContext) || (selectedContext as any).group_type === 'FRIEND'
    : false;
  const isGroup = !!selectedContext && !isFriend;

  const rawPhone = isFriend
    ? contextDisplay.phone ||
      (selectedContext as any)?.phone ||
      (selectedContext as any)?.friend_phone
    : undefined;

  const phoneNumber = rawPhone ? formatPhoneNumber(rawPhone) : undefined;
  const hasPhone = isFriend && !!phoneNumber;

  const handleActionPress = (e: any) => {
    e?.stopPropagation?.();
    if (selectedContext && onClear) {
      onClear();
    } else if (!disabled) {
      onPress();
    }
  };

  // Section label depending on context
  const sectionLabel = isPersonal
    ? 'Transaction for:'
    : isFriend
      ? 'With you and:'
      : 'Transaction for:';

  // Display title: full name or "Personal Expense" (avoids "My Exp" cut-off)
  const displayTitle = isPersonal
    ? 'Personal Expense'
    : contextDisplay.name || (selectedContext as any)?.name || 'Expense Context';

  return (
    <View className="w-full flex-col items-start px-5 pt-2 pb-2.5">
      {/* Label above the card */}
      <View className="mb-1.5 w-full flex-row items-center justify-between px-0.5">
        <Text
          variant="muted"
          size="l2"
          className={cn(
            'text-xs font-semibold tracking-wide',
            hasError ? 'text-error' : 'text-muted-foreground'
          )}>
          {sectionLabel}
        </Text>
        {hasError ? (
          <Text size="l2" className="text-error text-xs font-bold">
            Group / Friend required
          </Text>
        ) : isPersonal ? (
          <TouchableOpacity
            activeOpacity={0.7}
            disabled={disabled}
            onPress={onPress}
            className="flex-row items-center gap-x-1">
            <Ionicons name="people-outline" size={13} color={colors.primary} />
            <Text className="text-primary text-xs font-bold">Split with friend</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Main Full-Width Context Card */}
      <TouchableOpacity
        activeOpacity={disabled ? 1 : 0.75}
        disabled={disabled}
        onPress={onPress}
        className={cn(
          'bg-card w-full flex-row items-center rounded-sm border px-3.5 py-2.5',
          hasError ? 'border-error' : 'border-primary/30'
        )}>
        {/* Left Avatar / Icon Badge */}
        {isPersonal ? (
          <View className="bg-muted border-border mr-3 h-10 w-10 items-center justify-center rounded-full border">
            <Ionicons name="person" size={18} color={colors.gray[600]} />
          </View>
        ) : isFriend ? (
          <View className="mr-3">
            <Avatar
              source={contextDisplay.avatar || undefined}
              name={contextDisplay.name || undefined}
              size="md"
              fallbackBg="bg-primary-soft"
              fallbackTextColor="font-bold"
              initialsLength={2}
            />
          </View>
        ) : (
          <View className="bg-friend-soft border-friend/20 mr-3 h-10 w-10 items-center justify-center rounded-full border">
            <Ionicons name="people" size={18} color={financeColors.friend} />
          </View>
        )}

        {/* Center Title & Subtitle */}
        <View className="mr-2 flex-1 justify-center">
          <Text
            variant="default"
            size="p1"
            className="text-foreground text-[14px] leading-tight font-bold"
            numberOfLines={1}>
            {displayTitle}
          </Text>

          {isPersonal ? (
            <Text
              variant="muted"
              size="l2"
              className="text-muted-foreground mt-0.5 text-[11px] leading-tight font-medium"
              numberOfLines={1}>
              Only for you • Tap to split
            </Text>
          ) : hasPhone ? (
            <View className="mt-0.5 flex-row items-center">
              <Ionicons name="call-outline" size={11} color={colors.gray[500]} />
              <Text
                variant="muted"
                size="l2"
                className="text-muted-foreground ml-1 text-[11px] leading-tight font-medium"
                numberOfLines={1}>
                {phoneNumber}
              </Text>
            </View>
          ) : isGroup ? (
            <Text
              variant="muted"
              size="l2"
              className="text-muted-foreground mt-0.5 text-[11px] leading-tight font-medium"
              numberOfLines={1}>
              {memberCount === 1 ? 'Self' : memberCount ? `${memberCount} members` : 'Group'} • Tap to change
            </Text>
          ) : null}
        </View>

        {/* Right Actions & Badges */}
        <View className="flex-row items-center gap-x-2">
          {/* {isFriend && (
            <View className="bg-friend-soft border border-friend/20 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-bold text-friend uppercase tracking-wider">
                Friend
              </Text>
            </View>
          )}

          {isGroup && (
            <View className="bg-friend-soft border border-friend/20 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-bold text-friend uppercase tracking-wider">
                {(selectedContext as any)?.group_type || 'Group'}
              </Text>
            </View>
          )} */}

          {/* Remove (X) Button — only shown when a friend or group is selected */}
          {!disabled && !isPersonal && (
            <TouchableOpacity
              activeOpacity={0.6}
              onPress={handleActionPress}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="bg-expense-soft border-error/20 h-8 w-8 items-center justify-center rounded-full border active:opacity-75">
              <Ionicons name="close" size={16} color={colors.finance.expense} />
            </TouchableOpacity>
          )}

          {/* Chevron for Personal tap hint */}
          {isPersonal && !disabled && (
            <Ionicons name="chevron-forward" size={18} color={colors.gray[400]} />
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
};
