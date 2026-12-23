import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { Text } from '@/components/ui/atoms/Text';
import { MethodTabs } from './MethodTabs';
import { ParticipantCard } from './ParticipantCard';
import { SplitInput } from './SplitInput';
import { SplitParticipant, SplitDetailItem, SplitMethod } from '../../types';

interface SplitSectionProps {
  participants: SplitParticipant[];
  splitDetails: SplitDetailItem[];
  setSplitDetails: (splitDetails: SplitDetailItem[]) => void;
  splitMethod: SplitMethod;
  amount: number;
  remaining: number;
  isSingleMember: boolean;
  onSplitMethodChange: (method: SplitMethod) => void;
  onToggleParticipant: (id: string) => void;
  onSelectAll: () => void;
  transactionType?: string;
  currentUserId?: string;
  isFriendGroup?: boolean;
}

export const SplitSection: React.FC<SplitSectionProps> = ({
  participants,
  splitDetails,
  setSplitDetails,
  splitMethod,
  amount,
  remaining,
  isSingleMember,
  onSplitMethodChange,
  onToggleParticipant,
  onSelectAll,
  transactionType,
  currentUserId,
  isFriendGroup,
}) => {
  const { dark: isDark } = useTheme();
  const isSettlement = transactionType === 'SETTLEMENT';

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between mb-3">
        <Text variant="muted" size="p2" className="font-bold uppercase tracking-widest">
          {isSettlement ? 'Received By' : 'Split Method'}
        </Text>
        <View className={`px-3 py-1 rounded-full ${Math.abs(remaining) < 0.01 ? 'bg-income-soft' : 'bg-expense-soft'}`}>
          <Text variant="default" size="p2" className={`font-bold text-[10px] uppercase ${Math.abs(remaining) < 0.01 ? 'text-income' : 'text-expense'}`}>
            {Math.abs(remaining) < 0.01 ? 'All Settled' : `Left: ₹${remaining.toFixed(2)}`}
          </Text>
        </View>
      </View>

      {!isSettlement && (
        <MethodTabs
          methods={['EQUAL', 'EXACT', 'PERCENTAGE'] as const}
          activeMethod={splitMethod}
          onChange={onSplitMethodChange}
          isSingleMember={isSingleMember}
        />
      )}

      <View className="flex-row items-center justify-between px-1 mb-2">
        <Text variant="muted" size="p2" className="font-semibold">
          {isSettlement ? 'Recipient' : `Participants (${splitDetails.length})`}
        </Text>
        {(!isSingleMember && !isSettlement) && (
          <TouchableOpacity onPress={onSelectAll}>
            <Text variant="default" size="l1" className="font-bold text-primary uppercase">Select All</Text>
          </TouchableOpacity>
        )}
      </View>

      <View className="space-y-2">
        {participants.map((m: SplitParticipant) => {
          const mId = String(m.user_id || m.id);


          const splitItem = splitDetails.find(s => String(s.user_id || s.id) === mId);
          const isSelected = !!splitItem;

          return (
            <ParticipantCard
              key={mId}
              member={m}
              isSelected={isSelected}
              isSingleMember={isSingleMember}
              onToggle={onToggleParticipant}
              rightContent={
                isSelected ? (
                  <SplitInput
                    value={splitMethod === 'EXACT' || splitMethod === 'EQUAL' ? (splitItem.owed_amount || 0) : (splitItem.percentage || 0)}
                    isPercentage={splitMethod === 'PERCENTAGE'}
                    isReadonly={splitMethod === 'EQUAL'}
                    isDark={isDark}
                    onChange={(num) => {
                      if (splitMethod === 'EXACT') {
                        setSplitDetails(splitDetails.map((s: SplitDetailItem) => String(s.user_id || s.id) === mId ? { ...s, owed_amount: num } : s));
                      } else if (splitMethod === 'PERCENTAGE') {
                        setSplitDetails(splitDetails.map((s: SplitDetailItem) => String(s.user_id || s.id) === mId ? { ...s, percentage: num, owed_amount: (amount * num) / 100 } : s));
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
