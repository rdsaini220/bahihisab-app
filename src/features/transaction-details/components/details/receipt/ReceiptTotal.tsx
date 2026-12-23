import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { TransactionDetail } from '@/types/transactions';
import { formatNumber } from '@/utils/formatNumber';

interface ReceiptTotalProps {
  transaction: TransactionDetail;
}

export const ReceiptTotal = ({ transaction }: ReceiptTotalProps) => {
  return (
    <View className="bg-muted/80 rounded-sm p-4 mb-6">
      <View className="flex-row justify-between items-end mb-4">
        <Text size="h3" className="font-black text-foreground">Total</Text>
        <Text size="h2" className="font-black text-foreground">
          {formatNumber(transaction.amount, { currency: transaction.currency })}
        </Text>
      </View>

      <View className="flex-row justify-between items-center mb-1">
        <Text size="l2" className="text-muted-foreground font-medium">Payment Method</Text>
        <Text size="l2" className="font-semibold text-foreground">{transaction.payment_method}</Text>
      </View>
    </View>
  );
};
