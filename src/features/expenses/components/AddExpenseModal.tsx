import React, { useEffect, useState } from 'react';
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
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useCreateExpense } from '../api/useExpensesApi';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_MODES,
  QUICK_EXPENSE_AMOUNTS,
  parseExpenseAmount,
} from '../constants';
import type { ExpenseCategory, ExpensePaymentMode } from '../types';

export { EXPENSE_CATEGORIES } from '../constants';

interface AddExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  initialCategory?: ExpenseCategory;
  initialTitle?: string;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  visible,
  onClose,
  initialCategory = 'tea_misc',
  initialTitle = '',
}) => {
  const { colors, isDark } = useTheme();
  const { footerBottomPadding } = useSafeAreaPadding();
  const createExpense = useCreateExpense();

  const [category, setCategory] = useState<ExpenseCategory>(initialCategory);
  const [title, setTitle] = useState(initialTitle);
  const [titleTouched, setTitleTouched] = useState(Boolean(initialTitle));
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<ExpensePaymentMode>('cash');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const catMeta = EXPENSE_CATEGORIES.find((c) => c.key === initialCategory);
    setCategory(initialCategory);
    setTitle(initialTitle || catMeta?.label || '');
    setTitleTouched(Boolean(initialTitle));
    setAmount('');
    setMode('cash');
    setNote('');
    setFormError(null);
  }, [visible, initialCategory, initialTitle]);

  const handleSelectCategory = (catKey: ExpenseCategory) => {
    setCategory(catKey);
    if (!titleTouched) {
      const meta = EXPENSE_CATEGORIES.find((c) => c.key === catKey);
      if (meta) setTitle(meta.label);
    }
    if (formError) setFormError(null);
  };

  const handleClose = () => {
    setFormError(null);
    onClose();
  };

  const handleSave = async () => {
    const selectedMeta = EXPENSE_CATEGORIES.find((c) => c.key === category);
    const cleanTitle = title.trim() || selectedMeta?.label || 'Shop Kharch';
    const num = parseExpenseAmount(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setFormError('Kitna kharch hua? Sahi amount likhein.');
      return;
    }
    setFormError(null);
    try {
      await createExpense.mutateAsync({
        category,
        title: cleanTitle,
        amount: num.toFixed(2),
        payment_mode: mode,
        note: note.trim() || null,
      });
      handleClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Kharch save nahi ho paya. Dobara try karein.');
    }
  };

  const activeCategoryMeta = EXPENSE_CATEGORIES.find((c) => c.key === category);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}
        className="flex-1 justify-end">
        <Pressable className="flex-1" onPress={handleClose} />
        <View
          style={{
            maxHeight: '90%',
            paddingBottom: Math.max(footerBottomPadding, 20),
          }}
          className="rounded-t-3xl border-t border-border bg-card px-5 pt-3.5">
          <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
          <View className="mb-3 flex-row items-center justify-between">
            <View>
              <Text size="s2" className="font-bold text-foreground">
                Kharch Likho
              </Text>
              <Text size="c1" variant="muted">
                Bas amount aur category chuno, done!
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {formError ? (
              <View className="mb-3 flex-row items-center gap-2 rounded-xl border border-error/40 bg-error-soft px-3.5 py-2.5">
                <Ionicons name="alert-circle-outline" size={18} color={colors.error} />
                <Text size="c1" className="flex-1 font-semibold text-error-dark dark:text-error">
                  {formError}
                </Text>
              </View>
            ) : null}

            {/* 1. Amount FIRST — biggest, easiest tap */}
            <Text size="c1" className="mb-1.5 font-bold text-foreground">
              1. Kitna kharch hua? *
            </Text>
            <Input
              value={amount}
              onChangeText={(txt) => {
                setAmount(txt);
                if (formError) setFormError(null);
              }}
              placeholder="0"
              keyboardType="decimal-pad"
              autoFocus
              leftSlot={
                <Text size="h3" className="font-bold text-primary">
                  ₹
                </Text>
              }
              inputStyle={{ fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="min-h-14 border-primary/50"
            />
            <View className="mt-2 mb-4 flex-row flex-wrap gap-2">
              {QUICK_EXPENSE_AMOUNTS.map((val) => {
                const selected = amount === String(val);
                return (
                  <Pressable
                    key={val}
                    onPress={() => {
                      setAmount(String(val));
                      if (formError) setFormError(null);
                    }}
                    className={`rounded-full border px-3.5 py-1.5 active:opacity-75 ${
                      selected ? 'border-primary bg-emerald-soft' : 'border-border bg-background'
                    }`}>
                    <Text
                      size="c1"
                      className={`font-bold ${selected ? 'text-primary' : 'text-foreground'}`}
                      style={{ fontVariant: ['tabular-nums'] }}>
                      ₹{val}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* 2. Category — 1-tap friendly icons */}
            <Text size="c1" className="mb-2 font-bold text-foreground">
              2. Kis cheez ka kharch?
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const active = category === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    onPress={() => handleSelectCategory(cat.key)}
                    className={`flex-row items-center gap-1.5 rounded-full border px-3 py-2 active:opacity-80 ${
                      active ? 'border-secondary bg-secondary' : 'border-border bg-background'
                    }`}>
                    <Ionicons
                      name={cat.icon}
                      size={15}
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

            {/* 3. Payment Mode — clear Cash Galla hint */}
            <Text size="c1" className="mb-1.5 font-bold text-foreground">
              3. Paise kaise diye?
            </Text>
            <View className="flex-row gap-2">
              {PAYMENT_MODES.map((m) => {
                const active = mode === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setMode(m.key)}
                    className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border active:opacity-80 ${
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-background'
                    }`}>
                    <Ionicons
                      name={m.icon}
                      size={16}
                      color={active ? colors.primary : colors.mutedForeground}
                    />
                    <Text
                      size="c1"
                      className={`font-bold ${active ? 'text-primary' : 'text-foreground'}`}>
                      {m.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text size="c1" variant="muted" className="mt-1.5 mb-4">
              {mode === 'cash'
                ? 'Cash chunne par aaj ke galla se apne aap minus hoga.'
                : 'Online / Bank kharch galla cash ko change nahi karega.'}
            </Text>

            {/* Optional Details */}
            <View className="gap-3">
              <View>
                <Text size="c1" variant="muted" className="mb-1 font-semibold">
                  Naam / Detail (Optional)
                </Text>
                <Input
                  value={title}
                  onChangeText={(txt) => {
                    setTitleTouched(true);
                    setTitle(txt);
                  }}
                  placeholder={activeCategoryMeta?.hint ?? 'Kharch ka naam'}
                  leftIcon="receipt-outline"
                />
              </View>

              <View>
                <Text size="c1" variant="muted" className="mb-1 font-semibold">
                  Note (Optional)
                </Text>
                <Input
                  value={note}
                  onChangeText={setNote}
                  placeholder="Bill number ya yaad rakhne ki baat"
                  leftIcon="create-outline"
                />
              </View>

              <Button
                label={createExpense.isPending ? 'Save ho raha hai...' : 'Save Kharch'}
                variant="secondary"
                loading={createExpense.isPending}
                leftIcon={
                  <Ionicons name="checkmark-circle-outline" size={18} color={colors.highlight} />
                }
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
