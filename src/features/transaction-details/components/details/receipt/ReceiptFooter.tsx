import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { TransactionDetail } from '@/types/transactions';

interface ReceiptFooterProps {
  transaction: TransactionDetail;
  myId: string;
}

export const ReceiptFooter = ({ transaction, myId }: ReceiptFooterProps) => {
  return (
    <View>
      {/* Notes Section */}
      {transaction.description && (
        <View className="mb-6 px-6">
          <Text size="l2" className="text-muted-foreground font-bold mb-2 uppercase tracking-widest">Notes</Text>
          <Text size="l1" className="text-foreground/80 leading-5">{transaction.description}</Text>
        </View>
      )}
      {/* Bottom Footer Info */}
      <View className="bg-muted/20 px-6 py-2 items-center justify-center border-t border-border/10">
        <Text size="l2" className="text-muted-foreground font-semibold tracking-widest">
          Powered By Bahipen
        </Text>
      </View>
    </View>
  );
};
