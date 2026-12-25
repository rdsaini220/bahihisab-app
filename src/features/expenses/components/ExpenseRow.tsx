import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { EXPENSE_CATEGORIES, PAYMENT_MODES, formatExpenseMoney } from '../constants';
import type { ShopExpenseItem } from '../types';

export { formatExpenseMoney, parseExpenseAmount } from '../constants';

interface ExpenseRowProps {
  item: ShopExpenseItem;
}

export const ExpenseRow: React.FC<ExpenseRowProps> = ({ item }) => {
  const { colors } = useTheme();
  const meta = EXPENSE_CATEGORIES.find((c) => c.key === item.category);
  const modeMeta = PAYMENT_MODES.find((m) => m.key === item.payment_mode);
  const iconName = meta?.icon ?? 'receipt-outline';
  const isCash = item.payment_mode === 'cash';

  return (
    <View className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-soft">
        <Ionicons name={iconName} size={18} color={colors.primary} />
      </View>

      <View className="min-w-0 flex-1">
        <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
          {item.title}
        </Text>
        <View className="mt-1 flex-row items-center gap-2">
          <View
            className={`rounded-full px-2 py-0.5 ${
              isCash ? 'bg-warning-soft' : 'bg-info-soft'
            }`}>
            <Text
              size="c1"
              className={`font-semibold ${
                isCash ? 'text-warning-dark dark:text-warning' : 'text-info-dark dark:text-primary'
              }`}>
              {modeMeta?.shortLabel ?? item.payment_mode.toUpperCase()}
            </Text>
          </View>
          <Text size="c1" variant="muted">
            {item.expense_date}
          </Text>
        </View>
      </View>

      <Text
        size="p2"
        className="font-bold text-error"
        style={{ fontVariant: ['tabular-nums'] }}>
        - {formatExpenseMoney(item.amount)}
      </Text>
    </View>
  );
};
