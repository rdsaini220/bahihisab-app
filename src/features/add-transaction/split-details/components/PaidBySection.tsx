import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { Text } from '@/components/ui/atoms/Text';
import { MethodTabs } from './MethodTabs';
import { ParticipantCard } from './ParticipantCard';
import { SplitInput } from './SplitInput';
import { PaidByItem, PaidMethod, SplitParticipant } from '../../types';

interface PaidBySectionProps {
  participants: SplitParticipant[];
  transactionType: string;
  paidBy: PaidByItem[];
  setPaidBy: (paidBy: PaidByItem[]) => void;
  paidMethod: PaidMethod;
  amount: number;
  remainingPaid: number;
  isSingleMember: boolean;
  onPaidMethodChange: (method: PaidMethod) => void;
  onTogglePayer: (id: string) => void;
  onSelectAllPayers: () => void;
}

export const PaidBySection: React.FC<PaidBySectionProps> = ({
  participants,
  transactionType,
  paidBy,
  setPaidBy,
  paidMethod,
  amount,
  remainingPaid,
  isSingleMember,
  onPaidMethodChange,
  onTogglePayer,
  onSelectAllPayers,
}) => {
  const { dark: isDark } = useTheme();

  return (
    <View className="mb-6 pb-2">
      <View className="flex-row items-center justify-between mb-3">
        <Text variant="muted" size="p2" className="font-bold uppercase tracking-widest">
          {transactionType === 'INCOME'
            ? 'Received By Method'
            : transactionType === 'INVESTMENT'
              ? 'Invested By Method'
              : transactionType === 'SETTLEMENT'
                ? 'Paid By'
                : 'Paid By Method'}
        </Text>
        {paidMethod !== 'FULL' && (
          <View className={`px-3 py-1 rounded-full ${Math.abs(remainingPaid) < 0.01 ? 'bg-income-soft' : 'bg-expense-soft'}`}>
            <Text variant="default" size="p2" className={`font-bold text-[10px] uppercase ${Math.abs(remainingPaid) < 0.01 ? 'text-income' : 'text-expense'}`}>
              {Math.abs(remainingPaid) < 0.01 ? 'All Settled' : `Left: ₹${remainingPaid.toFixed(2)}`}
            </Text>
          </View>
        )}
      </View>

      {transactionType !== 'SETTLEMENT' && (
        <MethodTabs
          methods={['FULL', 'EQUAL', 'EXACT', 'PERCENTAGE'] as const}
          activeMethod={paidMethod}
          onChange={onPaidMethodChange}
          isSingleMember={isSingleMember}
        />
      )}

      <View className="flex-row items-center justify-between px-1 mb-2">
        <Text variant="muted" size="p2" className="font-semibold">
          {transactionType === 'INCOME' ? 'Recipients' : transactionType === 'INVESTMENT' ? 'Investors' : 'Payers'} ({paidMethod === 'FULL' ? 1 : paidBy.length})
        </Text>
        {!isSingleMember && paidMethod !== 'FULL' && transactionType !== 'SETTLEMENT' && (
          <TouchableOpacity onPress={onSelectAllPayers}>
            <Text variant="default" size="l1" className="font-bold text-primary uppercase">Select All</Text>
          </TouchableOpacity>
        )}
      </View>

      <View className="space-y-2">
        {participants.map((m: SplitParticipant) => {
          const mId = String(m.user_id || m.id);
          const payerItem = paidBy.find(p => String(p.user_id || p.id) === mId);
          const isPayer = !!payerItem;

          return (
            <ParticipantCard
              key={mId}
              member={m}
              isSelected={isPayer}
              isSingleMember={isSingleMember}
              onToggle={onTogglePayer}
              subtitle={isPayer && paidMethod === 'FULL' ? (transactionType === 'INCOME' ? 'Receiving Full' : transactionType === 'INVESTMENT' ? 'Investing Full' : 'Paying Full') : undefined}
              isRoundedCheck={paidMethod === 'FULL'}
              rightContent={
                isPayer && paidMethod !== 'FULL' ? (
                  <SplitInput
                    value={paidMethod === 'EXACT' || paidMethod === 'EQUAL' ? (payerItem.amount || 0) : (payerItem.percentage || 0)}
                    isPercentage={paidMethod === 'PERCENTAGE'}
                    isReadonly={paidMethod === 'EQUAL'}
                    isDark={isDark}
                    onChange={(num) => {
                      if (paidMethod === 'EXACT') {
                        setPaidBy(paidBy.map((p: PaidByItem) => String(p.user_id || p.id) === mId ? { ...p, amount: num } : p));
                      } else if (paidMethod === 'PERCENTAGE') {
                        setPaidBy(paidBy.map((p: PaidByItem) => String(p.user_id || p.id) === mId ? { ...p, percentage: num, amount: (amount * num) / 100 } : p));
                      }
                    }}
                  />
                ) : undefined
              }
            />
          );
        })}
      </View>
    </View>
  );
};
