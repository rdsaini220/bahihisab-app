import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useCloseGalla, useExpenses, useGallaToday, useOpenGalla } from '../api/useExpensesApi';
import { AddExpenseModal, EXPENSE_CATEGORIES } from '../components/AddExpenseModal';
import type { ExpenseRange, ShopExpenseItem } from '../types';

interface ExpensesGallaScreenProps {
  onBack: () => void;
  initialTab?: 'galla' | 'expenses';
  autoOpenAdd?: boolean;
}

function fmtMoney(val?: string | number | null): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${Math.abs(num).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

export const ExpensesGallaScreen: React.FC<ExpensesGallaScreenProps> = ({
  onBack,
  initialTab = 'galla',
  autoOpenAdd = false,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [activeTab, setActiveTab] = useState<'galla' | 'expenses'>(initialTab);
  const [expRange, setExpRange] = useState<ExpenseRange>('month');
  const [isAddOpen, setIsAddOpen] = useState(autoOpenAdd);

  const gallaQuery = useGallaToday();
  const todayExpQuery = useExpenses('today');
  const listExpQuery = useExpenses(expRange);
  const openGalla = useOpenGalla();
  const closeGalla = useCloseGalla();

  const [openingInput, setOpeningInput] = useState('');
  const [openingDirty, setOpeningDirty] = useState(false);
  const [actualInput, setActualInput] = useState('');
  const [actualDirty, setActualDirty] = useState(false);

  const galla = gallaQuery.data;

  // Sync server values into controlled inputs only when user is not actively editing them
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
    const n = parseAmount(actualInput);
    return Number.isFinite(n) ? n - expectedVal : null;
  }, [actualInput, expectedVal, galla?.difference]);

  const handleSaveOpening = async () => {
    const n = openingInput.trim() === '' ? 0 : parseAmount(openingInput);
    if (!Number.isFinite(n) || n < 0) {
      toast.error('Enter valid opening cash.');
      return;
    }
    try {
      await openGalla.mutateAsync({ opening_cash: n.toFixed(2) });
      setOpeningDirty(false);
    } catch {
      // handled by mutation error toast
    }
  };

  const handleCloseGalla = async () => {
    const actual = parseAmount(actualInput);
    if (!Number.isFinite(actual) || actual < 0) {
      toast.error('Enter actual cash counted.');
      return;
    }
    const opening =
      openingDirty && openingInput.trim() !== ''
        ? parseAmount(openingInput)
        : openingDirty
          ? 0
          : undefined;
    if (opening !== undefined && (!Number.isFinite(opening) || opening < 0)) {
      toast.error('Enter valid opening cash.');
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

  const renderExpenseRow = (item: ShopExpenseItem) => {
    const meta = EXPENSE_CATEGORIES.find((c) => c.key === item.category);
    const iconName = meta?.icon ?? 'receipt-outline';
    return (
      <View
        key={item.id}
        className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-soft">
          <Ionicons name={iconName} size={18} color={colors.primary} />
        </View>
        <View className="min-w-0 flex-1">
          <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
            {item.title}
          </Text>
          <Text size="c1" variant="muted" className="mt-0.5 capitalize">
            Paid via {item.payment_mode.toUpperCase()} • {item.expense_date}
          </Text>
        </View>
        <Text
          size="p2"
          className="font-bold text-error"
          style={{ fontVariant: ['tabular-nums'] }}>
          - {fmtMoney(item.amount)}
        </Text>
      </View>
    );
  };

  const isMatched = liveDiff !== null && Math.abs(liveDiff) < 0.01;
  const statusLabel =
    liveDiff === null
      ? 'Not Counted'
      : isMatched
        ? 'Galla Matched'
        : liveDiff > 0
          ? `Excess ${fmtMoney(liveDiff)}`
          : `Short ${fmtMoney(liveDiff)}`;

  return (
    <ScreenContainer>
      <Header
        title="Expenses & Galla"
        onBackPress={onBack}
        rightActions={
          <Pressable
            onPress={() => setIsAddOpen(true)}
            className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-4 active:opacity-80">
            <Ionicons name="add" size={16} color={colors.highlight} />
            <Text size="c1" className="font-bold text-white">
              Expense
            </Text>
          </Pressable>
        }
      />
      <AppContainer className="flex-1 pt-3">
        {/* Segmented Tabs */}
        <View className="mb-4 flex-row rounded-full border border-border bg-muted p-1">
          {(
            [
              { key: 'galla', label: 'Galla Cash Match' },
              { key: 'expenses', label: 'Daily Expenses' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                className={`min-h-10 flex-1 items-center justify-center rounded-full ${
                  active ? 'bg-secondary' : 'bg-transparent'
                }`}>
                <Text
                  size="c1"
                  className={`font-bold ${active ? 'text-white' : 'text-muted-foreground'}`}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={normalScrollStyle}
          refreshControl={
            <RefreshControl
              refreshing={gallaQuery.isRefetching || listExpQuery.isRefetching}
              onRefresh={() => {
                void gallaQuery.refetch();
                void todayExpQuery.refetch();
                void listExpQuery.refetch();
              }}
              tintColor={colors.primary}
            />
          }>
          {activeTab === 'galla' ? (
            gallaQuery.isLoading ? (
              <ActivityIndicator className="mt-12" size="large" color={colors.primary} />
            ) : gallaQuery.isError ? (
              <View className="items-center gap-3 rounded-2xl border border-error/30 bg-error-soft p-5">
                <Ionicons name="alert-circle-outline" size={28} color={colors.error} />
                <Text size="p2" className="text-center font-semibold text-foreground">
                  {gallaQuery.error?.message || 'Unable to load Galla cash drawer.'}
                </Text>
                <Button
                  label="Retry"
                  variant="secondary"
                  onPress={() => void gallaQuery.refetch()}
                />
              </View>
            ) : (
              <>
                {/* Cash Drawer Match Card */}
                <View className="mb-5 rounded-2xl border border-border bg-card p-4">
                  <View className="mb-3 flex-row items-center justify-between gap-2">
                    <Text size="p1" className="font-bold text-foreground">
                      Today&apos;s Cash Drawer
                    </Text>
                    <View
                      className={`flex-row items-center gap-1 rounded-full px-3 py-1 ${
                        isMatched
                          ? 'bg-emerald-soft'
                          : liveDiff === null
                            ? 'bg-muted'
                            : 'bg-warning-soft'
                      }`}>
                      <Ionicons
                        name={isMatched ? 'checkmark-circle-outline' : 'time-outline'}
                        size={14}
                        color={isMatched ? colors.primary : colors.warningDark}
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

                  <View className="gap-2.5 border-b border-border/60 pb-3">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text size="p2" variant="muted">
                        Opening Cash (Morning)
                      </Text>
                      <View className="flex-row items-center gap-2">
                        <TextInput
                          value={openingInput}
                          onChangeText={(txt) => {
                            setOpeningDirty(true);
                            setOpeningInput(txt);
                          }}
                          keyboardType="decimal-pad"
                          placeholder="0"
                          placeholderTextColor={colors.mutedForeground}
                          className="rounded-lg border border-border bg-background text-sm font-bold text-foreground"
                          style={{
                            minWidth: 88,
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            textAlign: 'right',
                            fontVariant: ['tabular-nums'],
                            includeFontPadding: false,
                          }}
                        />
                        <Pressable
                          disabled={openGalla.isPending}
                          onPress={() => void handleSaveOpening()}
                          className={`rounded-lg bg-emerald-soft px-3 py-2 active:opacity-75 ${
                            openGalla.isPending ? 'opacity-60' : ''
                          }`}>
                          <Text size="c1" className="font-bold text-primary">
                            {openGalla.isPending ? '...' : 'Set'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Text size="p2" variant="muted">
                        (+) Cash Sales Today
                      </Text>
                      <Text
                        size="p2"
                        className="font-bold text-primary"
                        style={{ fontVariant: ['tabular-nums'] }}>
                        + {fmtMoney(galla?.cash_sales)}
                      </Text>
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Text size="p2" variant="muted">
                        (+) Udhar Cash Collected
                      </Text>
                      <Text
                        size="p2"
                        className="font-bold text-primary"
                        style={{ fontVariant: ['tabular-nums'] }}>
                        + {fmtMoney(galla?.udhar_collected_cash)}
                      </Text>
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Text size="p2" variant="muted">
                        (-) Cash Expenses
                      </Text>
                      <Text
                        size="p2"
                        className="font-bold text-error"
                        style={{ fontVariant: ['tabular-nums'] }}>
                        - {fmtMoney(galla?.cash_expenses)}
                      </Text>
                    </View>
                  </View>

                  <View className="my-3 flex-row items-center justify-between">
                    <Text size="p1" className="font-bold text-foreground">
                      Expected in Galla
                    </Text>
                    <Text
                      size="h3"
                      className="font-bold text-secondary dark:text-primary"
                      style={{ fontVariant: ['tabular-nums'] }}>
                      {fmtMoney(galla?.expected_closing_cash)}
                    </Text>
                  </View>

                  {/* Actual Cash Input */}
                  <View className="flex-row items-center justify-between rounded-xl border-2 border-primary bg-background px-4 py-2.5">
                    <Text size="p2" className="font-bold text-foreground">
                      Actual Cash Counted
                    </Text>
                    <View className="flex-row items-center">
                      <Text size="p1" className="mr-1 font-bold text-primary">
                        ₹
                      </Text>
                      <TextInput
                        value={actualInput}
                        onChangeText={(txt) => {
                          setActualDirty(true);
                          setActualInput(txt);
                        }}
                        keyboardType="decimal-pad"
                        placeholder="0"
                        placeholderTextColor={colors.mutedForeground}
                        className="text-xl font-bold text-foreground"
                        style={{
                          minWidth: 96,
                          paddingHorizontal: 0,
                          paddingVertical: 4,
                          textAlign: 'right',
                          fontVariant: ['tabular-nums'],
                          includeFontPadding: false,
                        }}
                      />
                    </View>
                  </View>

                  <Button
                    label={closeGalla.isPending ? 'Saving...' : 'Match & Close Galla'}
                    variant="secondary"
                    loading={closeGalla.isPending}
                    leftIcon={
                      <Ionicons name="checkmark-done-outline" size={18} color={colors.highlight} />
                    }
                    onPress={() => void handleCloseGalla()}
                    className="mt-3"
                  />
                </View>

                {/* Today's Expenses Preview */}
                <View className="mb-2 flex-row items-center justify-between">
                  <Text size="p1" className="font-bold text-foreground">
                    Today&apos;s Expenses
                  </Text>
                  <Text
                    size="c1"
                    className="font-bold text-error"
                    style={{ fontVariant: ['tabular-nums'] }}>
                    Total: {fmtMoney(todayExpQuery.data?.total_amount)}
                  </Text>
                </View>
                {(todayExpQuery.data?.items ?? []).length === 0 ? (
                  <View className="items-center rounded-2xl border border-dashed border-border bg-card p-6">
                    <Text size="c1" variant="muted">
                      No expenses logged today. Tap + Expense to add one.
                    </Text>
                  </View>
                ) : (
                  (todayExpQuery.data?.items ?? []).map(renderExpenseRow)
                )}
              </>
            )
          ) : (
            <>
              {/* Range Pills */}
              <View className="mb-3 flex-row gap-2">
                {(['today', 'week', 'month', 'all'] as ExpenseRange[]).map((r) => {
                  const active = expRange === r;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => setExpRange(r)}
                      className={`rounded-full border px-3.5 py-1.5 ${
                        active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                      }`}>
                      <Text
                        size="c1"
                        className={`font-bold capitalize ${
                          active ? 'text-white' : 'text-foreground'
                        }`}>
                        {r}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Total Summary */}
              <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-border bg-card p-4">
                <View>
                  <Text size="c1" variant="muted">
                    Total Expenses ({expRange})
                  </Text>
                  <Text
                    size="h2"
                    className="mt-1 font-bold text-error"
                    style={{ fontVariant: ['tabular-nums'] }}>
                    {fmtMoney(listExpQuery.data?.total_amount)}
                  </Text>
                </View>
                <Text size="c1" variant="muted">
                  {listExpQuery.data?.total ?? 0} entries
                </Text>
              </View>

              {listExpQuery.isLoading ? (
                <ActivityIndicator className="mt-8" size="large" color={colors.primary} />
              ) : listExpQuery.isError ? (
                <View className="items-center gap-3 rounded-2xl border border-error/30 bg-error-soft p-5">
                  <Ionicons name="alert-circle-outline" size={26} color={colors.error} />
                  <Text size="p2" className="text-center font-semibold text-foreground">
                    {listExpQuery.error?.message || 'Unable to load expenses.'}
                  </Text>
                  <Button
                    label="Retry"
                    variant="secondary"
                    onPress={() => void listExpQuery.refetch()}
                  />
                </View>
              ) : (listExpQuery.data?.items ?? []).length === 0 ? (
                <View className="items-center rounded-2xl border border-dashed border-border bg-card p-8">
                  <Text size="p2" variant="muted">
                    No expenses recorded in this period.
                  </Text>
                </View>
              ) : (
                (listExpQuery.data?.items ?? []).map(renderExpenseRow)
              )}
            </>
          )}
        </ScrollView>
      </AppContainer>

      <AddExpenseModal visible={isAddOpen} onClose={() => setIsAddOpen(false)} />
    </ScreenContainer>
  );
};
