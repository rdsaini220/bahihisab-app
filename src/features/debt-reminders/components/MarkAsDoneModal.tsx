import React from 'react';
import { View } from 'react-native';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { DebtReminder } from '../types/debtReminder.types';
import { formatNumber } from '@/utils/formatNumber';
import { useAuthStore } from '@/core/store/auth.store';

interface MarkAsDoneModalProps {
  visible: boolean;
  onClose: () => void;
  reminder: DebtReminder | null;
  onMarkOnly: (reminder: DebtReminder) => void;
  onMarkAndAddTransaction: (reminder: DebtReminder) => void;
}

export const MarkAsDoneModal: React.FC<MarkAsDoneModalProps> = ({
  visible,
  onClose,
  reminder,
  onMarkOnly,
  onMarkAndAddTransaction,
}) => {
  const myId = useAuthStore((state) => state.user?.id);

  if (!reminder) return null;

  const isDenaHai = String(reminder.from_user_id) === String(myId);
  const isLenaHai = String(reminder.to_user_id) === String(myId);

  const debtorName = reminder.from_user_name || reminder.from_user?.name || 'Member';
  const creditorName = reminder.to_user_name || reminder.to_user?.name || 'Member';

  let messageContent = null;
  if (isDenaHai) {
    messageContent = (
      <Text size="p2" variant="muted" className="mb-6 leading-6">
        {"You are marking the payment of "}
        <Text size="p2" className="font-semibold text-expense">₹{formatNumber(reminder.amount)}</Text>
        {" to "}
        <Text size="p2" className="font-semibold text-foreground">{creditorName}</Text>
        {" as "}
        <Text size="p2" className="font-semibold text-expense">paid</Text>
        {". If you haven't recorded this in the app yet, would you like to add it as a transaction now?"}
      </Text>
    );
  } else if (isLenaHai) {
    messageContent = (
      <Text size="p2" variant="muted" className="mb-6 leading-6">
        {"You are marking the receipt of "}
        <Text size="p2" className="font-semibold text-income">₹{formatNumber(reminder.amount)}</Text>
        {" from "}
        <Text size="p2" className="font-semibold text-foreground">{debtorName}</Text>
        {" as "}
        <Text size="p2" className="font-semibold text-income">paid</Text>
        {". If you haven't recorded this in the app yet, would you like to add it as a transaction now?"}
      </Text>
    );
  } else {
    messageContent = (
      <Text size="p2" variant="muted" className="mb-6 leading-6">
        {"You are marking the settlement of "}
        <Text size="p2" className="font-semibold text-settlement">₹{formatNumber(reminder.amount)}</Text>
        {" between "}
        <Text size="p2" className="font-semibold text-foreground">{debtorName}</Text>
        {" and "}
        <Text size="p2" className="font-semibold text-foreground">{creditorName}</Text>
        {" as "}
        <Text size="p2" className="font-semibold text-settlement">paid</Text>
        {". If this hasn't been recorded in the app yet, would you like to add it as a transaction now?"}
      </Text>
    );
  }

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Mark as Paid"
    >
      <View className="w-full">
        {messageContent}

        <View className="flex-col gap-y-3 w-full">
          <Button
            label="Yes, Add Transaction"
            onPress={() => onMarkAndAddTransaction(reminder)}
            variant="primary"
            className="w-full rounded-xl h-12"
          />
          <Button
            label="No, Just Mark Done"
            onPress={() => onMarkOnly(reminder)}
            variant="secondary"
            className="w-full rounded-xl h-12"
          />
        </View>
      </View>
    </AppModal>
  );
};
