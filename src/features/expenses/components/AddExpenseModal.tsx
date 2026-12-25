import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useCreateExpense } from '../api/useExpensesApi';
import type { ExpenseCategory, ExpensePaymentMode } from '../types';

export const EXPENSE_CATEGORIES: Array<{
  key: ExpenseCategory;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'electricity', label: 'Electricity', icon: 'flash-outline' },
  { key: 'rent', label: 'Rent', icon: 'home-outline' },
  { key: 'salary', label: 'Salary', icon: 'people-outline' },
  { key: 'transport', label: 'Transport', icon: 'car-outline' },
  { key: 'tea_misc', label: 'Tea & Misc', icon: 'cafe-outline' },
  { key: 'maintenance', label: 'Repair', icon: 'build-outline' },
  { key: 'other', label: 'Other', icon: 'receipt-outline' },
];

interface AddExpenseModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ visible, onClose }) => {
  const { colors, isDark } = useTheme();
  const { footerBottomPadding } = useSafeAreaPadding();
  const createExpense = useCreateExpense();

  const [category, setCategory] = useState<ExpenseCategory>('tea_misc');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<ExpensePaymentMode>('cash');
  const [note, setNote] = useState('');

  const handleClose = () => {
    setTitle('');
    setAmount('');
    setNote('');
    onClose();
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    const num = Number(amount.replace(/[^0-9.]/g, ''));
    if (!cleanTitle) {
      toast.error('Please enter expense title.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      toast.error('Please enter a valid amount.');
      return;
    }
    try {
      await createExpense.mutateAsync({
        category,
        title: cleanTitle,
        amount: num.toFixed(2),
        payment_mode: mode,
        note: note.trim() || null,
      });
      handleClose();
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}
        className="flex-1 justify-end">
        <Pressable className="flex-1" onPress={handleClose} />
        <View
          style={{ paddingBottom: Math.max(footerBottomPadding, 20) }}
          className="max-h-[88%] rounded-t-3xl border-t border-border bg-card px-5 pt-4">
          <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
          <View className="mb-4 flex-row items-center justify-between">
            <Text size="s2" className="font-bold text-foreground">
              Add Shop Expense
            </Text>
            <Pressable
              onPress={handleClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text size="c1" variant="muted" className="mb-2 font-semibold">
              Category
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const active = category === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    onPress={() => setCategory(cat.key)}
                    className={`flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 ${
                      active ? 'border-secondary bg-secondary' : 'border-border bg-background'
                    }`}>
                    <Ionicons
                      name={cat.icon}
                      size={14}
                      color={active ? colors.highlight : colors.primary}
                    />
                    <Text
                      size="c1"
                      className={`font-semibold ${active ? 'text-white' : 'text-foreground'}`}>
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="gap-3">
              <View>
                <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                  Title *
                </Text>
                <Input
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Staff Tea, Auto Freight, Electricity"
                  leftIcon="receipt-outline"
                />
              </View>

              <View>
                <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                  Amount (₹) *
                </Text>
                <Input
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  leftSlot={
                    <Text size="p1" className="font-bold text-primary">
                      ₹
                    </Text>
                  }
                  inputStyle={{ fontVariant: ['tabular-nums'], fontWeight: '700' }}
                />
              </View>

              <View>
                <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                  Paid Via
                </Text>
                <View className="flex-row gap-2">
                  {(['cash', 'upi', 'bank'] as ExpensePaymentMode[]).map((m) => {
                    const active = mode === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setMode(m)}
                        className={`min-h-10 flex-1 items-center justify-center rounded-xl border ${
                          active ? 'border-primary bg-emerald-soft' : 'border-border bg-background'
                        }`}>
                        <Text
                          size="c1"
                          className={`font-bold uppercase ${
                            active ? 'text-primary' : 'text-foreground'
                          }`}>
                          {m}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View>
                <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                  Note (Optional)
                </Text>
                <Input
                  value={note}
                  onChangeText={setNote}
                  placeholder="Bill number or remark"
                  leftIcon="create-outline"
                />
              </View>

              <Button
                label={createExpense.isPending ? 'Saving...' : 'Save Expense'}
                onPress={() => void handleSave()}
                disabled={createExpense.isPending}
                className="mt-2"
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
