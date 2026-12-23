import React, { memo, useCallback, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { TransactionItem } from '../../types';

/** Shared tap + long-press Edit/Delete handlers for transaction feeds. */
export function useTransactionRowActions(onCustomOpen?: (tx: TransactionItem) => void) {
  const router = useRouter();
  const [selectedActionTx, setSelectedActionTx] = useState<TransactionItem | null>(null);

  const handleOpenTransaction = useCallback(
    (tx: TransactionItem) => {
      if (onCustomOpen) {
        onCustomOpen(tx);
        return;
      }
      router.push(
        routes.transaction.detail(String(tx.id), {
          groupId: tx.group_id ? String(tx.group_id) : '',
        })
      );
    },
    [onCustomOpen, router]
  );

  const handleEditTransaction = useCallback(
    (id: string) => {
      router.push(routes.transaction.edit(id));
    },
    [router]
  );

  const handleLongPressTransaction = useCallback((tx: TransactionItem) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    setSelectedActionTx(tx);
  }, []);

  const handleCloseActionModal = useCallback(() => {
    setSelectedActionTx(null);
  }, []);

  return {
    selectedActionTx,
    handleOpenTransaction,
    handleEditTransaction,
    handleLongPressTransaction,
    handleCloseActionModal,
  };
}

interface TransactionRowActionsModalProps {
  transaction: TransactionItem | null;
  onClose: () => void;
  onEdit: (id: string) => void;
  onDelete: (transaction: TransactionItem) => void;
}

/**
 * Shared long-press actions modal for Group, Friend, and All Transactions feeds.
 * Replaces per-row ReanimatedSwipeable to eliminate fast-scroll blank screens on Android
 * while preserving quick Edit and Delete access.
 */
export const TransactionRowActionsModal = memo(
  ({ transaction, onClose, onEdit, onDelete }: TransactionRowActionsModalProps) => {
    const { colors } = useTheme();
    const isSettlement = transaction?.transaction_type === 'SETTLEMENT';
    const title = transaction
      ? (isSettlement ? transaction.description || transaction.title : transaction.title) ||
        'Transaction Options'
      : 'Transaction Options';

    const handleEdit = () => {
      if (!transaction) return;
      const id = transaction.id;
      onClose();
      onEdit(id);
    };

    const handleDelete = () => {
      if (!transaction) return;
      const target = transaction;
      onClose();
      onDelete(target);
    };

    return (
      <AppModal visible={transaction !== null} onClose={onClose} title={title}>
        <View className="w-full gap-2.5 pt-2">
          <AppPressable
            onPress={handleEdit}
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel="Edit Transaction"
            className="bg-muted flex-row items-center rounded-xl px-4 py-3.5">
            <View className="bg-income-soft mr-3 h-9 w-9 items-center justify-center rounded-lg">
              <Ionicons name="create-outline" size={18} color={colors.primary} />
            </View>
            <Text size="p2" className="font-semibold">
              Edit Transaction
            </Text>
          </AppPressable>

          <AppPressable
            onPress={handleDelete}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel="Delete Transaction"
            className="bg-expense-soft flex-row items-center rounded-xl px-4 py-3.5">
            <View className="bg-card mr-3 h-9 w-9 items-center justify-center rounded-lg">
              <Ionicons name="trash-outline" size={18} color={colors.finance.expense} />
            </View>
            <Text size="p2" className="text-expense font-semibold">
              Delete Transaction
            </Text>
          </AppPressable>
        </View>
      </AppModal>
    );
  }
);

TransactionRowActionsModal.displayName = 'TransactionRowActionsModal';
