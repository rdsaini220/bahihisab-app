import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';
import { useTheme } from '@/core/hooks/useTheme';
import { useCloseGalla, useOpenGalla } from '../api/useExpensesApi';
import { QUICK_OPENING_AMOUNTS, formatExpenseMoney, parseExpenseAmount } from '../constants';
import type { ExpenseCategory, GallaStatusResponse, ShopExpenseItem } from '../types';
import { ExpenseRow } from './ExpenseRow';

interface GallaTabContentProps {
  galla?: GallaStatusResponse;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  todayExpenses: ShopExpenseItem[];
  todayExpensesTotal?: string;
  onQuickAddExpense: (category?: ExpenseCategory, title?: string) => void;
}

export const GallaTabContent: React.FC<GallaTabContentProps> = ({
  galla,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  todayExpenses,
  todayExpensesTotal,
  onQuickAddExpense,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const openGalla = useOpenGalla();
  const closeGalla = useCloseGalla();

  const [openingInput, setOpeningInput] = useState('');
  const [openingDirty, setOpeningDirty] = useState(false);
  const [actualInput, setActualInput] = useState('');
  const [actualDirty, setActualDirty] = useState(false);

  useEffect(() => {
    if (!galla || openingDirty) return;
    const val = Number(galla.opening_cash ?? 0);
    setOpeningInput(val > 0 ? String(val) : '');
  }, [galla, openingDirty]);

  useEffect(() => {
    if (!galla || actualDirty) return;
    if (galla.actual_cash != null) {
      const val = Number(galla.actual_cash);
      setActualInput(Number.isFinite(val) ? String(val) : '');
    } else {
      setActualInput('');
    }
  }, [galla, actualDirty]);

  const expectedVal = Number(galla?.expected_closing_cash ?? 0);

  const liveDiff = useMemo(() => {
    if (actualInput.trim() === '') {
      return galla?.difference != null ? Number(galla.difference) : null;
    }
    const n = parseExpenseAmount(actualInput);
    return Number.isFinite(n) ? n - expectedVal : null;
  }, [actualInput, expectedVal, galla?.difference]);

  const saveOpeningAmount = async (amount: number) => {
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error('Sahi opening cash likhein.');
      return;
    }
    try {
      await openGalla.mutateAsync({ opening_cash: amount.toFixed(2) });
      setOpeningInput(amount > 0 ? String(amount) : '0');
      setOpeningDirty(false);
    } catch {
      // handled by mutation error toast
    }
  };

  const handleCloseGalla = async () => {
    const actual = parseExpenseAmount(actualInput);
    if (!Number.isFinite(actual) || actual < 0) {
      toast.error('Abhi galla mein kitna cash hai, wo likhein.');
      return;
    }
    const opening =
      openingDirty && openingInput.trim() !== ''
        ? parseExpenseAmount(openingInput)
        : openingDirty
          ? 0
          : undefined;
    if (opening !== undefined && (!Number.isFinite(opening) || opening < 0)) {
      toast.error('Sahi opening cash likhein.');
      return;
    }
    try {
      await closeGalla.mutateAsync({
        actual_cash: actual.toFixed(2),
        opening_cash: opening !== undefined ? opening.toFixed(2) : null,
      });
      setOpeningDirty(false);
      setActualDirty(false);
    } catch {
      // handled by mutation error toast
    }
  };

  if (isLoading) {
    return <LoadingState title={t('loading.galla')} />;
  }

  if (isError) {
    return (
      <View className="items-center gap-3 rounded-2xl border border-error/30 bg-error-soft p-5">
        <Ionicons name="alert-circle-outline" size={30} color={colors.error} />
        <Text size="p2" className="text-center font-bold text-foreground">
          Galla load nahi ho paya
        </Text>
        <Text size="c1" variant="muted" className="text-center">
          {errorMessage || 'Internet ya shop connection check karke dobara try karein.'}
        </Text>
        <Button label="Dobara Try Karein" variant="secondary" onPress={onRetry} />
      </View>
    );
  }

  const isMatched = liveDiff !== null && Math.abs(liveDiff) < 0.01;
  const statusLabel =
    liveDiff === null
      ? 'Ginti baki hai'
      : isMatched
        ? 'Bilkul Sahi!'
        : liveDiff > 0
          ? `${formatExpenseMoney(liveDiff)} Zyada`
          : `${formatExpenseMoney(liveDiff)} Kam`;

  return (
    <>
      {/* Step 1: Opening Cash */}
      <View className="mb-3 rounded-2xl border border-border bg-card p-4">
        <View className="mb-2 flex-row items-center gap-2">
          <View className="h-6 w-6 items-center justify-center rounded-full bg-secondary">
            <Text size="c1" className="font-bold text-highlight">
              1
            </Text>
          </View>
          <View className="flex-1">
            <Text size="p2" className="font-bold text-foreground">
              Subah galla mein kitna cash tha?
            </Text>
            <Text size="c1" variant="muted">
              Dukaan kholte waqt jo chillar / cash rakha tha
            </Text>
          </View>
        </View>

        <View className="mt-2 flex-row items-center gap-2">
          <View className="flex-1 flex-row items-center rounded-xl border border-border bg-background px-3 py-2">
            <Text size="p1" className="mr-1 font-bold text-primary">
              ₹
            </Text>
            <TextInput
              value={openingInput}
              onChangeText={(txt) => {
                setOpeningDirty(true);
                setOpeningInput(txt);
              }}
              keyboardType="decimal-pad"
              numberOfLines={1}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              className="flex-1 text-base font-bold text-foreground"
              style={{
                paddingHorizontal: 0,
                paddingVertical: 2,
                fontVariant: ['tabular-nums'],
                includeFontPadding: false,
              }}
            />
          </View>
          <Pressable
            disabled={openGalla.isPending}
            onPress={() => void saveOpeningAmount(openingInput.trim() === '' ? 0 : parseExpenseAmount(openingInput))}
            className={`min-h-11 items-center justify-center rounded-xl bg-secondary px-4 active:opacity-80 ${
              openGalla.isPending ? 'opacity-60' : ''
            }`}>
            <Text size="c1" className="font-bold text-white">
              {openGalla.isPending ? '...' : 'Save'}
            </Text>
          </Pressable>
        </View>

        <View className="mt-2.5 flex-row flex-wrap gap-2">
          {QUICK_OPENING_AMOUNTS.map((val) => (
            <Pressable
              key={val}
              disabled={openGalla.isPending}
              onPress={() => void saveOpeningAmount(val)}
              className="rounded-full border border-border bg-background px-3 py-1 active:opacity-75">
              <Text
                size="c1"
                className="font-semibold text-foreground"
                style={{ fontVariant: ['tabular-nums'] }}>
                ₹{val}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Auto Hisaab Summary */}
      <View className="mb-3 rounded-2xl border border-border bg-card p-4">
        <View className="mb-2.5 flex-row items-center justify-between">
          <Text size="p2" className="font-bold text-foreground">
            Aaj ka Auto Hisaab
          </Text>
          <View className="rounded-full bg-emerald-soft px-2.5 py-0.5">
            <Text size="c1" className="font-semibold text-primary">
              Auto
            </Text>
          </View>
        </View>

        <View className="gap-2 border-b border-border/60 pb-3">
          <View className="flex-row items-center justify-between">
            <Text size="c1" variant="muted">
              (+) Subah ka Cash
            </Text>
            <Text size="p2" className="font-semibold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
              {formatExpenseMoney(galla?.opening_cash)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text size="c1" variant="muted">
              (+) Cash Billing (Aaj)
            </Text>
            <Text size="p2" className="font-bold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
              + {formatExpenseMoney(galla?.cash_sales)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text size="c1" variant="muted">
              (+) Udhar Mila (Cash)
            </Text>
            <Text size="p2" className="font-bold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
              + {formatExpenseMoney(galla?.udhar_collected_cash)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Text size="c1" variant="muted">
                (-) Cash Kharch (Aaj)
              </Text>
              <Pressable onPress={() => onQuickAddExpense('tea_misc')} hitSlop={6}>
                <Text size="c1" className="font-bold text-primary">
                  + Add
                </Text>
              </Pressable>
            </View>
            <Text size="p2" className="font-bold text-error" style={{ fontVariant: ['tabular-nums'] }}>
              - {formatExpenseMoney(galla?.cash_expenses)}
            </Text>
          </View>
        </View>

        <View className="mt-3 flex-row items-center justify-between">
          <Text size="p2" className="font-bold text-foreground">
            Galla mein hona chahiye
          </Text>
          <Text
            size="h3"
            className="font-bold text-secondary dark:text-primary"
            style={{ fontVariant: ['tabular-nums'] }}>
            {formatExpenseMoney(galla?.expected_closing_cash)}
          </Text>
        </View>
      </View>

      {/* Step 2: Count & Match */}
      <View className="mb-5 rounded-2xl border border-border bg-card p-4">
        <View className="mb-2.5 flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2">
            <View className="h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary">
              <Text size="c1" className="font-bold text-highlight">
                2
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                Abhi galla cash?
              </Text>
              <Text size="c1" variant="muted" numberOfLines={1}>
                Notes & sikke ginkar likhein
              </Text>
            </View>
          </View>
          <View
            className={`shrink-0 flex-row items-center gap-1 rounded-full px-2.5 py-1 ${
              isMatched ? 'bg-emerald-soft' : liveDiff === null ? 'bg-muted' : 'bg-warning-soft'
            }`}>
            <Ionicons
              name={isMatched ? 'checkmark-circle' : liveDiff === null ? 'time-outline' : 'alert-circle'}
              size={14}
              color={isMatched ? colors.primary : liveDiff === null ? colors.mutedForeground : colors.warningDark}
            />
            <Text
              size="c1"
              className={`font-bold ${
                isMatched
                  ? 'text-primary'
                  : liveDiff === null
                    ? 'text-muted-foreground'
                    : 'text-warning-dark dark:text-warning'
              }`}>
              {statusLabel}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center rounded-xl border-2 border-primary bg-background px-4 py-2.5">
          <Text size="h3" className="mr-1.5 font-bold text-primary">
            ₹
          </Text>
          <TextInput
            value={actualInput}
            onChangeText={(txt) => {
              setActualDirty(true);
              setActualInput(txt);
            }}
            keyboardType="decimal-pad"
            numberOfLines={1}
            placeholder="0"
            placeholderTextColor={colors.mutedForeground}
            className="flex-1 text-xl font-bold text-foreground"
            style={{
              paddingHorizontal: 0,
              paddingVertical: 4,
              fontVariant: ['tabular-nums'],
              includeFontPadding: false,
            }}
          />
        </View>

        <Button
          label={closeGalla.isPending ? 'Save ho raha hai...' : 'Galla Match & Close Karein'}
          variant="secondary"
          loading={closeGalla.isPending}
          leftIcon={<Ionicons name="checkmark-done-outline" size={18} color={colors.highlight} />}
          onPress={() => void handleCloseGalla()}
          className="mt-3"
        />

        {galla?.is_closed ? (
          <View className="mt-2.5 flex-row items-center justify-center gap-1.5 rounded-xl bg-emerald-soft px-3 py-2">
            <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
            <Text size="c1" className="font-semibold text-primary">
              Aaj ka galla closed hai. Zarurat ho toh dobara update kar sakte hain.
            </Text>
          </View>
        ) : null}
      </View>

      {/* Today's Expenses Preview */}
      <View className="mb-2 flex-row items-center justify-between">
        <Text size="p1" className="font-bold text-foreground">
          Aaj ka Kharch
        </Text>
        <Text size="c1" className="font-bold text-error" style={{ fontVariant: ['tabular-nums'] }}>
          Total: {formatExpenseMoney(todayExpensesTotal)}
        </Text>
      </View>
      {todayExpenses.length === 0 ? (
        <Pressable
          onPress={() => onQuickAddExpense('tea_misc')}
          className="flex-row items-center justify-between rounded-2xl border border-dashed border-border bg-card p-4 active:opacity-80">
          <View className="flex-1 pr-3">
            <Text size="p2" className="font-semibold text-foreground">
              Abhi tak koi kharch nahi likha
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              Chai, auto bhada, ya bijli bill likhne ke liye tap karein
            </Text>
          </View>
          <View className="h-9 w-9 items-center justify-center rounded-full bg-emerald-soft">
            <Ionicons name="add" size={20} color={colors.primary} />
          </View>
        </Pressable>
      ) : (
        todayExpenses.map((item) => <ExpenseRow key={item.id} item={item} />)
      )}
    </>
  );
};
