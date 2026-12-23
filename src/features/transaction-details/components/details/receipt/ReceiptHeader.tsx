import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { Image } from 'expo-image';
import { format } from 'date-fns';
import { TransactionDetail } from '@/types/transactions';

interface ReceiptHeaderProps {
  transaction: TransactionDetail;
}

export const ReceiptHeader = ({ transaction }: ReceiptHeaderProps) => {
  const formattedDate = (() => {
    try {
      const d = transaction?.date ? new Date(transaction.date) : new Date();
      return isNaN(d.getTime()) ? '' : format(d, 'dd.MM.yyyy hh:mm a');
    } catch {
      return '';
    }
  })();

  const receiptNumber = transaction?.id
    ? String(transaction.id).substring(0, 8).toUpperCase()
    : '--------';

  return (
    <View className="p-6 pb-4">
      {/* Header Row: Logo & Receipt Info */}
      <View className="flex-row justify-between items-start mb-6">
        <View className="flex-row items-center gap-x-2">
          <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center overflow-hidden">
            <Image
              source={require('@/assets/logo/logo.png')}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
          </View>
          <Text size="l1" className="font-bold text-foreground">Bahipen</Text>
        </View>
        <View className="items-end">
          <Text size="p2" className="text-muted-foreground font-medium">
            Receipt #{receiptNumber}
          </Text>
          {formattedDate ? (
            <Text size="l1" className="text-muted-foreground mt-0.5">
              {formattedDate}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Hero Title */}
      <Text size="p1" className="font-black text-foreground leading-tight mb-2">
        {transaction?.title || 'Untitled Transaction'}
      </Text>

      <View className="gap-y-1.5">
        <View className="flex-row justify-between items-center">
          <Text size="l2" className="text-muted-foreground font-medium">Category</Text>
          <Text size="l2" className="font-semibold text-foreground">{transaction?.category || 'General'}</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text size="l2" className="text-muted-foreground font-medium">Type</Text>
          <Text size="l2" className="font-semibold text-foreground">{transaction?.transaction_type || 'EXPENSE'}</Text>
        </View>
        {transaction?.group_type !== 'FRIEND' && transaction?.group_name ? (
          <View className="flex-row justify-between items-center">
            <Text size="l2" className="text-muted-foreground font-medium">Group</Text>
            <Text size="l2" className="font-semibold text-foreground">{transaction.group_name}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};
