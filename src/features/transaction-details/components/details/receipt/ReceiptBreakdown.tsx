import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { TransactionDetail } from '@/types/transactions';
import { formatNumber } from '@/utils/formatNumber';

interface ReceiptBreakdownProps {
  transaction: TransactionDetail;
  myId: string;
}

export const ReceiptBreakdown = ({ transaction, myId }: ReceiptBreakdownProps) => {
  const paidByList = Array.isArray(transaction?.paid_by) ? transaction.paid_by : [];
  const splitDetailsList = Array.isArray(transaction?.split_details) ? transaction.split_details : [];

  const paidByUserIds = new Set(paidByList.map((payer) => String(payer.user_id)));
  const splitUserIds = new Set(splitDetailsList.map((split) => String(split.user_id)));
  const allParticipantIds = new Set([...paidByUserIds, ...splitUserIds]);
  const isSelfOnlyTransaction =
    allParticipantIds.size === 1 && allParticipantIds.has(String(myId));
  const hasSameParticipants =
    paidByUserIds.size === splitUserIds.size &&
    [...paidByUserIds].every((userId) => splitUserIds.has(userId));

  const personalPaidByTitles: Record<string, string> = {
    EXPENSE: 'You Paid',
    INVESTMENT: 'You Invested',
    INCOME: 'You Received',
    LOAN: 'You Paid EMI',
    SETTLEMENT: 'Received By',
  };
  // Personal wording is only for a transaction containing you alone. Group and
  // friend transactions retain the original neutral receipt labels.
  const paidByTitle = isSelfOnlyTransaction
    ? personalPaidByTitles[transaction?.transaction_type] || 'Paid By'
    : transaction?.transaction_type === 'INCOME'
      ? 'Received By'
      : 'Paid By';
  const splitShareTitle = transaction?.transaction_type === 'SETTLEMENT' ? 'Received By' : 'Split Share';
  const showSplitDetails = splitUserIds.size > 0 && !hasSameParticipants;

  return (
    <View>
      {/* Paid By List */}
      <View className="mb-6">
        <Text size="l2" className="text-muted-foreground font-bold mb-3 uppercase tracking-widest">
          {paidByTitle}
        </Text>
        {paidByList.map((payer, idx) => (
          <View key={payer.user_id ? String(payer.user_id) : idx} className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center gap-x-3 flex-1">
              <Text size="l2" className="font-medium text-muted-foreground">{idx + 1}</Text>
              <Text size="l1" className="font-bold text-foreground flex-1" numberOfLines={1}>
                {payer.user_id === myId ? 'You' : (payer.name || 'Member')}
              </Text>
            </View>
            <Text size="l1" className="font-bold text-foreground">
              {formatNumber(payer.amount, { currency: transaction?.currency })}
            </Text>
          </View>
        ))}
      </View>

      {/* Do not repeat the split section when it contains the same people as paid by. */}
      {showSplitDetails && (
        <View className="mb-8">
          <Text size="l2" className="text-muted-foreground font-bold mb-3 uppercase tracking-widest">
            {splitShareTitle}
          </Text>
          {splitDetailsList.map((split, idx) => (
            <View key={split.user_id ? String(split.user_id) : idx} className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center gap-x-3 flex-1">
                <Text size="l2" className="font-medium text-muted-foreground">{idx + 1}</Text>
                <Text size="l1" className="font-medium text-foreground flex-1" numberOfLines={1}>
                  {split.user_id === myId ? 'You' : (split.name || 'Member')}
                </Text>
              </View>
              <Text size="l1" className="font-bold text-foreground">
                {formatNumber(split.owed_amount, { currency: transaction?.currency })}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
