import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Text } from '@/components/ui/atoms/Text';
import { GroupMember, BalanceDetail } from '../../types';
import { cn } from '@/utils/cn';
import { maskPhoneNumber, getContactDisplayName } from '@/utils/contactHelper';
import { useTheme } from '@/core/hooks/useTheme';

interface MemberListItemProps {
  member: GroupMember;
  showDivider?: boolean;
  isAdmin?: boolean;
  contactSuffixes?: Set<string>;
  myId?: string;
  balances?: BalanceDetail[];
  onRemoveMemberPress?: (member: GroupMember) => void;
}

export const MemberListItem = memo(
  ({
    member,
    showDivider = true,
    isAdmin = false,
    contactSuffixes,
    myId = '',
    balances = [],
    onRemoveMemberPress,
  }: MemberListItemProps) => {
    const { colors: themeColors } = useTheme();
    const isOwner =
      member.role?.toUpperCase() === 'OWNER' || member.role?.toUpperCase() === 'ADMIN';
    const isActive = member.is_active !== false;

    const displayName = useMemo(() => {
      return getContactDisplayName(member.phone_number, member.name || 'Anonymous');
    }, [member.phone_number, member.name]);

    const isPhoneNumberInContacts = useMemo(() => {
      if (!member.phone_number || !contactSuffixes) return false;
      const memberDigits = member.phone_number.replace(/\D/g, '');
      if (!memberDigits) return false;
      if (memberDigits.length >= 10) {
        return contactSuffixes.has(memberDigits.slice(-10));
      }
      return contactSuffixes.has(memberDigits);
    }, [member.phone_number, contactSuffixes]);

    // Admin/owner phone numbers are always visible to group members. Other member
    // numbers remain visible only to admins or when already saved as a contact.
    const displayPhoneNumber =
      isOwner || isAdmin || isPhoneNumberInContacts
        ? member.phone_number || 'No phone number'
        : member.phone_number
          ? maskPhoneNumber(member.phone_number)
          : 'No phone number';

    const memberBalance = balances.find((b) => b.user_id === member.user_id);
    const hasOutstandingBalance = memberBalance ? memberBalance.amount > 0 : false;

    return (
      <View
        className={cn(
          'bg-card flex-row items-center justify-between px-4 py-3.5',
          showDivider && 'border-border/55 border-b',
          !isActive && 'opacity-70'
        )}>
        <View className="mr-3 min-w-0 flex-1 flex-row items-center">
          <Avatar source={member.avatar?.url || undefined} name={displayName} size="md" />

          <View className="ml-3.5 min-w-0 flex-1">
            <View className="flex-row items-center gap-x-1.5">
              <Text
                size="b1"
                numberOfLines={1}
                className={cn(
                  'min-w-0 flex-shrink font-semibold',
                  !isActive ? 'text-muted-foreground' : 'text-foreground'
                )}>
                {displayName}
              </Text>
              {!isActive && (
                <View className="bg-muted rounded-sm px-1.5 py-0.5">
                  <Text size="l2" variant="muted" className="font-semibold">
                    Left
                  </Text>
                </View>
              )}
            </View>
            <Text size="l1" variant="muted" numberOfLines={1} className="mt-0.5">
              {displayPhoneNumber}
            </Text>
          </View>
        </View>

        <View className="shrink-0 flex-row items-center gap-x-2">
          <View
            className={cn(
              'rounded-sm px-2.5 py-1',
              isActive && isOwner ? 'bg-primary-soft' : 'bg-muted'
            )}>
            <Text
              size="l2"
              className={cn(
                'font-bold tracking-wider uppercase',
                isActive && isOwner ? 'text-primary' : 'text-muted-foreground'
              )}>
              {!isActive ? 'Former' : member.role || 'Member'}
            </Text>
          </View>

          {isAdmin && member.user_id !== myId && isActive && (
            <AppPressable
              onPress={() => onRemoveMemberPress?.(member)}
              haptic="light"
              scaleFeedback={false}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${displayName}`}
              className={cn(
                'h-8 w-8 items-center justify-center rounded-sm',
                hasOutstandingBalance ? 'bg-warning-soft' : 'bg-expense-soft'
              )}>
              <Ionicons
                name={hasOutstandingBalance ? 'alert-circle-outline' : 'person-remove-outline'}
                size={15}
                color={
                  hasOutstandingBalance ? themeColors.finance.loan : themeColors.finance.expense
                }
              />
            </AppPressable>
          )}
        </View>
      </View>
    );
  }
);

MemberListItem.displayName = 'MemberListItem';
