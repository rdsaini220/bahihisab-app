import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, Modal } from 'react-native';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { useSplitLogic } from './hooks/useSplitLogic';
import { PaidBySection } from './components/PaidBySection';
import { SplitSection } from './components/SplitSection';

import { SelectedContextType, PaidByItem, SplitDetailItem, PaidMethod, SplitMethod, SplitParticipant } from '../types';

export interface SplitDetailsSheetProps {
  isVisible: boolean;
  onClose: () => void;
  amount: number;
  transactionType: string;
  selectedContext: SelectedContextType | null;
  currentUserId: string;
  paidBy: PaidByItem[];
  setPaidBy: (paidBy: PaidByItem[]) => void;
  paidMethod: PaidMethod;
  setPaidMethod: (method: PaidMethod) => void;
  splitDetails: SplitDetailItem[];
  setSplitDetails: (split: SplitDetailItem[]) => void;
  splitMethod: SplitMethod;
  setSplitMethod: (method: SplitMethod) => void;
}

export const SplitDetailsSheet: React.FC<SplitDetailsSheetProps> = (props) => {
  const { insets, normalScrollPadding, screenPaddingHorizontal } = useSafeAreaPadding();

  const logic = useSplitLogic(props);
  const lastSyncedAmountRef = useRef<number | null>(null);

  // Auto-initialize and sync amounts when modal opens or amount changes
  useEffect(() => {
    if (props.isVisible && !logic.isGroupLoading) {
      const amountChanged = lastSyncedAmountRef.current !== props.amount;
      const isSettlement = props.transactionType === 'SETTLEMENT';

      if (amountChanged || props.paidBy.length === 0 || props.splitDetails.length === 0 || (isSettlement && (props.paidBy.length !== 1 || props.splitDetails.length !== 1))) {
        // ── Sync paidBy ──────────────────────────────────────────────────
        let currentPayerId = props.currentUserId;
        if (isSettlement) {
          // SETTLEMENT: strictly single payer with full amount
          currentPayerId = props.paidBy.length === 1 ? String(props.paidBy[0].user_id || props.paidBy[0].id) : props.currentUserId;
          props.setPaidBy([{ user_id: currentPayerId, amount: props.amount }]);
          props.setPaidMethod('FULL');
        } else if (props.paidBy.length === 0) {
          props.setPaidBy([{ user_id: props.currentUserId, amount: props.amount }]);
        } else {
          if (props.paidMethod === 'FULL') {
            props.setPaidBy(props.paidBy.map(p => ({ ...p, amount: props.amount })));
          } else if (props.paidMethod === 'EQUAL') {
            const share = props.amount / props.paidBy.length;
            props.setPaidBy(props.paidBy.map(p => ({ ...p, amount: share })));
          } else if (props.paidMethod === 'PERCENTAGE') {
            props.setPaidBy(props.paidBy.map(p => ({ ...p, amount: props.amount * ((p.percentage || 0) / 100) })));
          }
        }

        // ── Sync splitDetails ─────────────────────────────────────────────
        if (isSettlement) {
          // SETTLEMENT: strictly single recipient with full amount (never equally among group)
          const existingRecipient = (props.splitDetails.length === 1 && String(props.splitDetails[0].user_id || props.splitDetails[0].id) !== currentPayerId)
            ? props.splitDetails[0]
            : null;

          const recipientMember = existingRecipient || logic.participants.find(
            (p: SplitParticipant) => String(p.id || p.user_id) !== currentPayerId
          ) || logic.participants[0];

          if (recipientMember) {
            const recId = String(recipientMember.id || recipientMember.user_id);
            props.setSplitDetails([{
              user_id: recId,
              id: recId,
              name: (recipientMember as any).name,
              owed_amount: props.amount,
              split_method: 'EQUAL'
            }]);
          }
        } else if (props.splitDetails.length === 0 && logic.participants.length > 0) {
          // Default: split equally among all participants
          const splitAmount = props.amount / logic.participants.length;
          props.setSplitDetails(
            logic.participants.map((p: SplitParticipant) => ({
              user_id: p.id || p.user_id,
              owed_amount: splitAmount,
              split_method: 'EQUAL'
            }))
          );
        } else if (props.splitDetails.length > 0) {
          if (props.splitMethod === 'EQUAL') {
            const share = props.amount / props.splitDetails.length;
            props.setSplitDetails(props.splitDetails.map(s => ({ ...s, owed_amount: share })));
          } else if (props.splitMethod === 'PERCENTAGE') {
            props.setSplitDetails(props.splitDetails.map(s => ({ ...s, owed_amount: props.amount * ((s.percentage || 0) / 100) })));
          }
        }

        lastSyncedAmountRef.current = props.amount;
      }
    }
  }, [
    props.isVisible,
    logic.participants,
    props.amount,
    logic.isFriendGroup,
    logic.isGroupLoading,
    props.paidMethod,
    props.splitMethod,
    props.currentUserId,
    props.transactionType,
  ]);

  return (
    <Modal
      visible={props.isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={props.onClose}
    >
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top > 0 ? insets.top + 1 : 12 }}>
        <View className="px-6 pb-3 flex-row items-center justify-between">
          <Text variant="default" size="s1" className="font-bold">
            {props.transactionType === 'SETTLEMENT' ? 'Settlement Details' : 'Split Details'}
          </Text>
          <Button
            label="Done"
            onPress={props.onClose}
            className="h-10 px-5 rounded-full"
            labelClassName="text-sm"
          />
        </View>

        {logic.useTabs ? (
          <View className="px-6 pb-4 border-b border-border/50">
            <View className="flex-row bg-muted rounded-2xl p-1">
              {(['PAID_BY', 'SPLIT'] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => logic.setActiveTab(tab)}
                  className={`flex-1 py-3 items-center rounded-xl ${logic.activeTab === tab ? 'bg-background ' : ''}`}
                >
                  <Text variant="default" size="p2" className={`font-bold ${logic.activeTab === tab ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {tab === 'PAID_BY'
                      ? (props.transactionType === 'INCOME' ? 'Received By' : props.transactionType === 'INVESTMENT' ? 'Invested By' : 'Paid By')
                      : (props.transactionType === 'SETTLEMENT' ? 'Received By' : 'Split Method')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <View className="border-b border-border/50 w-full" />
        )}

        {logic.isGroupLoading ? (
          <View className="flex-1 items-center justify-center">
            <Text variant="muted" size="p2">Loading members...</Text>
          </View>
        ) : (
          <KeyboardAwareScrollView
            className="pt-4"
            contentContainerStyle={{ paddingBottom: normalScrollPadding, paddingHorizontal: screenPaddingHorizontal }}
            bottomOffset={20}
            showsVerticalScrollIndicator={false}
          >
            {(!logic.useTabs || logic.activeTab === 'PAID_BY') && (
              <PaidBySection
                participants={logic.participants}
                transactionType={props.transactionType}
                paidBy={props.paidBy}
                setPaidBy={props.setPaidBy}
                paidMethod={props.paidMethod}
                amount={props.amount}
                remainingPaid={logic.remainingPaid}
                isSingleMember={logic.isSingleMember}
                onPaidMethodChange={logic.handlers.handlePaidMethodChange}
                onTogglePayer={logic.handlers.handleTogglePayer}
                onSelectAllPayers={logic.handlers.handleSelectAllPayers}
              />
            )}

            {(!logic.useTabs || logic.activeTab === 'SPLIT') && (
              <SplitSection
                participants={logic.participants}
                splitDetails={props.splitDetails}
                setSplitDetails={props.setSplitDetails}
                splitMethod={props.splitMethod}
                amount={props.amount}
                remaining={logic.remaining}
                isSingleMember={logic.isSingleMember}
                onSplitMethodChange={logic.handlers.handleMethodChange}
                onToggleParticipant={logic.handlers.handleToggleParticipant}
                onSelectAll={logic.handlers.handleSelectAll}
                transactionType={props.transactionType}
                currentUserId={props.currentUserId}
                isFriendGroup={logic.isFriendGroup}
              />
            )}
          </KeyboardAwareScrollView>
        )}
      </View>
    </Modal>
  );
};
