import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { addDays, formatISO, subDays } from 'date-fns';
import { DateData } from 'react-native-calendars';
import { ReminderDateSection } from './ReminderDateSection';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { toast } from '@/components/primitives/toast/toast';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { BALANCE_STATUS_CONFIG } from '@/core/constants/ledgerConfig';
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import { cn } from '@/utils/cn';
import { formatNumber } from '@/utils/formatNumber';
import { useCreateDebtReminder } from '../hooks/useDebtReminders';
import { useMaxReminderAmount } from '../hooks/useMaxReminderAmount';

export interface GroupMemberOption {
  user_id: string;
  name: string;
  avatar_url?: string | null;
  net_balance?: number;
}

interface CreateDebtReminderSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  groupId?: string;
  members?: GroupMemberOption[];
  defaultTargetUserId?: string;
  defaultAmount?: number;
  onSuccess?: () => void;
}

const toLocalNoon = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);

export const CreateDebtReminderSheet: React.FC<CreateDebtReminderSheetProps> = ({
  sheetRef,
  groupId,
  members = [],
  defaultTargetUserId,
  defaultAmount,
  onSuccess,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const myId = useAuthStore((state) => state.user?.id);
  const createReminderMutation = useCreateDebtReminder();

  const selectableMembers = useMemo(
    () => members.filter((m) => String(m.user_id) !== String(myId)),
    [members, myId]
  );

  const [reminderDirection, setReminderDirection] = useState<'GET' | 'GIVE'>('GET');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    defaultTargetUserId || selectableMembers[0]?.user_id || ''
  );
  const [amountStr, setAmountStr] = useState<string>(defaultAmount ? String(defaultAmount) : '');

  const [dueDate, setDueDate] = useState<Date>(() => toLocalNoon(addDays(new Date(), 7)));
  const [reminderDate, setReminderDate] = useState<Date>(() =>
    toLocalNoon(subDays(addDays(new Date(), 7), 1))
  );
  const [activeDatePicker, setActiveDatePicker] = useState<'due' | 'reminder' | null>(null);

  const selectedMember = useMemo(
    () => selectableMembers.find((m) => String(m.user_id) === String(selectedMemberId)),
    [selectableMembers, selectedMemberId]
  );

  const memberNetBalance =
    selectedMember?.net_balance !== undefined ? selectedMember.net_balance : (defaultAmount ?? 0);

  const { maxAllowedAmount, pendingRemindersAmount, isDirectionLocked } = useMaxReminderAmount({
    groupId,
    myId,
    selectedMemberId,
    memberNetBalance,
  });

  const parsedInputAmount = parseFloat(amountStr);
  const isExceedingMax =
    maxAllowedAmount !== undefined &&
    !Number.isNaN(parsedInputAmount) &&
    parsedInputAmount > maxAllowedAmount;
  const isButtonDisabled =
    createReminderMutation.isPending ||
    Number.isNaN(parsedInputAmount) ||
    parsedInputAmount <= 0 ||
    isExceedingMax;

  const mutedHex = isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground;
  const textHex = isDark ? themeColors.dark.foreground : themeColors.foreground;

  const resetForm = useCallback(() => {
    setAmountStr(defaultAmount ? String(defaultAmount) : '');
    const defaultDue = toLocalNoon(addDays(new Date(), 7));
    setDueDate(defaultDue);
    setReminderDate(toLocalNoon(subDays(defaultDue, 1)));
    setActiveDatePicker(null);
    if (selectableMembers.length > 0) {
      setSelectedMemberId(defaultTargetUserId || selectableMembers[0]?.user_id || '');
    }
  }, [defaultAmount, defaultTargetUserId, selectableMembers]);

  const applySmartBalance = useCallback((bal: number) => {
    if (bal === 0) return;
    setReminderDirection(bal > 0 ? 'GET' : 'GIVE');
    setAmountStr(String(Math.abs(bal)));
  }, []);

  useEffect(() => {
    if (defaultTargetUserId) {
      setSelectedMemberId(defaultTargetUserId);
    } else if (selectableMembers.length > 0 && !selectedMemberId) {
      setSelectedMemberId(selectableMembers[0].user_id);
    }
  }, [defaultTargetUserId, selectableMembers, selectedMemberId]);

  useEffect(() => {
    if (!selectedMemberId || !selectedMember) return;
    if (selectedMember.net_balance !== undefined && selectedMember.net_balance !== 0) {
      setReminderDirection(selectedMember.net_balance > 0 ? 'GET' : 'GIVE');
      setAmountStr(String(Math.abs(selectedMember.net_balance)));
    } else if (defaultAmount) {
      setAmountStr(String(defaultAmount));
    }
  }, [selectedMemberId, selectedMember, memberNetBalance, defaultAmount]);

  const handleDirectionChange = useCallback(
    (direction: 'GET' | 'GIVE') => {
      if (isDirectionLocked) {
        toast.error("Direction is locked based on member's pending settlement status.");
        return;
      }
      setReminderDirection(direction);
    },
    [isDirectionLocked]
  );

  const handleDateSelect = useCallback(
    (day: DateData) => {
      const [year, month, date] = day.dateString.split('-').map(Number);
      // Use local noon (12:00) to avoid month-end rollover and IST->UTC previous-day shifts.
      const selected = new Date(year, month - 1, date, 12, 0, 0);

      if (activeDatePicker === 'due') {
        setDueDate(selected);
        setReminderDate(subDays(selected, 1));
      } else if (activeDatePicker === 'reminder') {
        setReminderDate(selected);
      }
      setActiveDatePicker(null);
    },
    [activeDatePicker]
  );

  const handleSubmit = async () => {
    const parsedAmount = parseFloat(amountStr);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Please enter a valid amount.');
      return;
    }

    if (maxAllowedAmount !== undefined && parsedAmount > maxAllowedAmount) {
      toast.error(`Amount cannot exceed available balance of ₹${formatNumber(maxAllowedAmount)}.`);
      return;
    }

    if (!selectedMemberId) {
      toast.error('Please select a member.');
      return;
    }

    if (!myId) {
      toast.error('User authentication error.');
      return;
    }

    // GET (You Get): selectedMember is Debtor, myId is Creditor.
    // GIVE (You Pay): myId is Debtor, selectedMember is Creditor.
    const fromUserId = reminderDirection === 'GET' ? selectedMemberId : myId;
    const toUserId = reminderDirection === 'GET' ? myId : selectedMemberId;
    const targetGroupId =
      groupId && String(groupId).trim() !== '' ? String(groupId).trim() : undefined;

    try {
      await createReminderMutation.mutateAsync({
        group_id: targetGroupId,
        from_user_id: fromUserId,
        to_user_id: toUserId,
        amount: parsedAmount,
        due_date: formatISO(dueDate),
        reminder_date: formatISO(reminderDate),
        status: 'PENDING',
      });

      toast.success('Debt reminder created successfully!');
      resetForm();
      sheetRef.current?.dismiss();
      onSuccess?.();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'Failed to create reminder';
      toast.error(errorMsg);
    }
  };

  const handleToggleDatePicker = useCallback((picker: 'due' | 'reminder') => {
    setActiveDatePicker((prev) => (prev === picker ? null : picker));
  }, []);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      snapPoints={['85%', '95%']}
      title="Create Debt Reminder"
      disableBottomSheetView
      onChange={(index) => {
        if (index === -1) resetForm();
      }}>
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 12 }}>
        {/* 1. Direction Toggle */}
        <View className="bg-muted border-border/35 mb-5 flex-row rounded-xl border p-1">
          {(['GET', 'GIVE'] as const).map((dir) => {
            const isSelected = reminderDirection === dir;
            const isGet = dir === 'GET';
            const lockedOut = isDirectionLocked && !isSelected;
            const label = isGet
              ? BALANCE_STATUS_CONFIG.YOU_GET.text
              : BALANCE_STATUS_CONFIG.YOU_PAY.text;

            return (
              <AppPressable
                key={dir}
                onPress={() => handleDirectionChange(dir)}
                haptic="selection"
                scaleFeedback={false}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className={cn(
                  'flex-1 flex-row items-center justify-center rounded-lg py-2.5',
                  isSelected && (isGet ? 'bg-income' : 'bg-expense'),
                  lockedOut && 'opacity-40'
                )}>
                <Ionicons
                  name={
                    isDirectionLocked && isSelected
                      ? 'lock-closed-outline'
                      : isGet
                        ? 'arrow-down-circle-outline'
                        : 'arrow-up-circle-outline'
                  }
                  size={17}
                  color={isSelected ? themeColors.primaryForeground : mutedHex}
                  style={{ marginRight: 6 }}
                />
                <Text
                  size="b2"
                  className={cn(
                    'font-bold capitalize',
                    isSelected ? 'text-primary-foreground' : 'text-muted-foreground'
                  )}>
                  {label}
                </Text>
              </AppPressable>
            );
          })}
        </View>

        {/* 2. Member Selector */}
        {selectableMembers.length > 0 && (
          <View className="mb-5">
            <Text size="c1" variant="muted" className="mb-2 font-bold tracking-widest uppercase">
              {reminderDirection === 'GET' ? 'Remind Who to Pay You?' : 'Remind to Pay Who?'}
            </Text>
            <GestureScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              nestedScrollEnabled
              contentContainerStyle={{ paddingRight: 16 }}>
              {selectableMembers.map((m) => {
                const isSelected = String(m.user_id) === String(selectedMemberId);
                return (
                  <AppPressable
                    key={m.user_id}
                    onPress={() => setSelectedMemberId(m.user_id)}
                    haptic="selection"
                    scaleFeedback={false}
                    className={cn(
                      'mr-2 flex-row items-center rounded-full border px-3.5 py-2',
                      isSelected ? 'bg-primary border-primary' : 'bg-card border-border/50'
                    )}>
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'person-outline'}
                      size={15}
                      color={isSelected ? themeColors.primaryForeground : mutedHex}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      size="l1"
                      className={cn(
                        'font-semibold',
                        isSelected ? 'text-primary-foreground' : 'text-foreground'
                      )}>
                      {m.name}
                    </Text>
                  </AppPressable>
                );
              })}
            </GestureScrollView>

            {memberNetBalance !== 0 && (
              <AppPressable
                onPress={() => applySmartBalance(memberNetBalance)}
                haptic="selection"
                scaleFeedback={false}
                className={cn(
                  'mt-3 flex-row items-center justify-between rounded-lg border px-3.5 py-3',
                  memberNetBalance > 0
                    ? 'bg-income-soft border-income/25'
                    : 'bg-expense-soft border-expense/25'
                )}>
                <View className="mr-2 flex-1 flex-row items-center">
                  <Ionicons
                    name={memberNetBalance > 0 ? 'arrow-down-circle' : 'arrow-up-circle'}
                    size={18}
                    color={
                      memberNetBalance > 0
                        ? themeColors.finance.income
                        : themeColors.finance.expense
                    }
                    style={{ marginRight: 10 }}
                  />
                  <View className="min-w-0 flex-1">
                    <Text size="l2" variant="muted" className="font-medium">
                      Pending Group Balance
                    </Text>
                    <Text size="b2" className="text-foreground mt-0.5 font-bold">
                      ₹{formatNumber(Math.abs(memberNetBalance))} (
                      {memberNetBalance > 0 ? 'You Get' : 'You Pay'})
                    </Text>
                  </View>
                </View>
                <Text
                  size="l2"
                  className={cn(
                    'shrink-0 font-semibold',
                    memberNetBalance > 0 ? 'text-income' : 'text-expense'
                  )}>
                  Tap to fill
                </Text>
              </AppPressable>
            )}
          </View>
        )}

        {/* 3. Amount Input */}
        <View className="mb-5">
          <View className="mb-2 flex-row items-center justify-between">
            <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
              Reminder Amount
            </Text>
            {maxAllowedAmount !== undefined && (
              <Text size="l2" variant="muted" className="font-semibold">
                Max: ₹{formatNumber(maxAllowedAmount)}
              </Text>
            )}
          </View>
          <View
            className={cn(
              'flex-row items-center rounded-lg border px-4 py-2.5',
              isExceedingMax ? 'border-expense bg-expense-soft' : 'border-border/50 bg-muted/40'
            )}>
            <Text
              size="h4"
              className={cn(
                'mr-2 font-extrabold',
                isExceedingMax ? 'text-expense' : 'text-primary'
              )}>
              ₹
            </Text>
            <TextInput
              className="font-sans"
              value={amountStr}
              onChangeText={setAmountStr}
              placeholder="0.00"
              placeholderTextColor={mutedHex}
              keyboardType="decimal-pad"
              style={{
                flex: 1,
                fontSize: 22,
                fontWeight: '700',
                color: isExceedingMax ? themeColors.finance.expense : textHex,
              }}
            />
          </View>
          {isExceedingMax ? (
            <Text size="l2" className="text-expense mt-1.5 ml-1 font-semibold">
              Amount cannot exceed available balance of ₹{formatNumber(maxAllowedAmount!)}
            </Text>
          ) : pendingRemindersAmount > 0 ? (
            <Text size="l2" variant="muted" className="mt-1.5 ml-1">
              ₹{formatNumber(pendingRemindersAmount)} already scheduled in pending reminders
            </Text>
          ) : null}
        </View>

        {/* 4. Schedule Dates & Calendar */}
        <ReminderDateSection
          dueDate={dueDate}
          reminderDate={reminderDate}
          activeDatePicker={activeDatePicker}
          onTogglePicker={handleToggleDatePicker}
          onSelectDate={handleDateSelect}
        />

        {/* 5. Submit */}
        <View className="mt-2">
          <Button
            label={createReminderMutation.isPending ? 'Sending...' : 'Send Debt Reminder'}
            onPress={handleSubmit}
            variant="primary"
            disabled={isButtonDisabled}
            className="h-12 rounded-xl"
            icon={
              createReminderMutation.isPending ? (
                <ActivityIndicator size="small" color={themeColors.primaryForeground} />
              ) : (
                <Ionicons name="notifications" size={18} color={themeColors.primaryForeground} />
              )
            }
          />
        </View>
      </BottomSheetScrollView>
    </AppBottomSheet>
  );
};
