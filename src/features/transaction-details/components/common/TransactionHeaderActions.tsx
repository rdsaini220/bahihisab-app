import React from 'react';
import { routes } from '@/core/navigation/routes';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useNavigation } from 'expo-router';
import { useDeleteTransactionWithConfirm } from '../../hooks/useTransactionDetails';
import { useTheme } from '@/core/hooks/useTheme';
import { TransactionDetail } from '@/types/transactions';

interface TransactionHeaderActionsProps {
  transaction: TransactionDetail;
}

export const TransactionHeaderActions = ({ transaction }: TransactionHeaderActionsProps) => {
  const router = useRouter();
  const navigation = useNavigation();
  const { colors } = useTheme();

  const { promptDelete, isDeleting } = useDeleteTransactionWithConfirm({
    transaction,
    onSuccess: () => {
      const navState = navigation.getState();
      const canLocalGoBack = Boolean(
        router.canGoBack() && navigation.canGoBack() && navState && navState.index > 0
      );

      if (canLocalGoBack) {
        router.back();
      } else {
        router.replace(routes.tabs.home);
      }
    },
  });

  return (
    <View className="mr-1 flex-row items-center gap-x-2">
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => router.push(routes.transaction.edit(transaction.id))}
        className="h-10 w-10 items-center justify-center active:opacity-85">
        <Ionicons name="create-outline" size={22} color={colors.primary} />
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={promptDelete}
        disabled={isDeleting}
        className="h-10 w-10 items-center justify-center active:opacity-85">
        <Ionicons
          name="trash-outline"
          size={22}
          color={colors.finance?.expense || colors.error || '#F75555'}
        />
      </TouchableOpacity>
    </View>
  );
};
