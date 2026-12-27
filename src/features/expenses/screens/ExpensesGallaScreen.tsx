import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AccessDeniedState, PERMISSIONS, useCan } from '@/core/authorization';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useExpenses, useGallaToday } from '../api/useExpensesApi';
import { AddExpenseModal } from '../components/AddExpenseModal';
import { ExpenseRow } from '../components/ExpenseRow';
import { GallaTabContent } from '../components/GallaTabContent';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_RANGE_LABELS,
  formatExpenseMoney,
} from '../constants';
import type { ExpenseCategory, ExpenseRange } from '../types';

interface ExpensesGallaScreenProps {
  onBack: () => void;
  initialTab?: 'galla' | 'expenses';
  autoOpenAdd?: boolean;
}

const QUICK_KHARCH_KEYS: ExpenseCategory[] = ['tea_misc', 'transport', 'electricity', 'salary'];

export const ExpensesGallaScreen: React.FC<ExpensesGallaScreenProps> = ({
  onBack,
  initialTab = 'galla',
  autoOpenAdd = false,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const canViewGalla = useCan(PERMISSIONS.CREATE_BILL);
  const canViewExpenses = useCan(PERMISSIONS.VIEW_REPORTS);
  const canAddExpense = useCan(PERMISSIONS.LOG_WASTE);

  const defaultTab: 'galla' | 'expenses' =
    initialTab === 'galla' && canViewGalla
      ? 'galla'
      : canViewExpenses || canAddExpense
        ? 'expenses'
        : 'galla';

  const [activeTab, setActiveTab] = useState<'galla' | 'expenses'>(defaultTab);
  const [expRange, setExpRange] = useState<ExpenseRange>('month');
  const [isAddOpen, setIsAddOpen] = useState(autoOpenAdd && canAddExpense);
  const [modalPreset, setModalPreset] = useState<{ category: ExpenseCategory; title: string }>({
    category: 'tea_misc',
    title: '',
  });

  const gallaQuery = useGallaToday(canViewGalla);
  const todayExpQuery = useExpenses('today', undefined, canViewExpenses);
  const listExpQuery = useExpenses(expRange, undefined, canViewExpenses);

  const openAddModal = (category: ExpenseCategory = 'tea_misc', title = '') => {
    if (!canAddExpense) return;
    setModalPreset({ category, title });
    setIsAddOpen(true);
  };

  const quickShortcuts = EXPENSE_CATEGORIES.filter((c) => QUICK_KHARCH_KEYS.includes(c.key));

  if (!canViewGalla && !canViewExpenses && !canAddExpense) {
    return (
      <ScreenContainer>
        <Header title="Galla & Kharch" subtitle="Roz ka cash & kharch" onBackPress={onBack} />
        <AppContainer className="pt-6">
          <AccessDeniedState
            permission={PERMISSIONS.VIEW_REPORTS}
            title="Galla & Kharch Access Nahi Hai"
            description="Ye section sirf shop owner ya authorized staff dekh sakte hain. Access ke liye apne shop owner se baat karein."
            actionLabel="Wapas Jayein"
            onAction={onBack}
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header
        title="Galla & Kharch"
        subtitle="Roz ka cash & kharch"
        onBackPress={onBack}
        rightActions={
          canAddExpense ? (
            <Pressable
              onPress={() => openAddModal('tea_misc')}
              className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-4 active:opacity-80">
              <Ionicons name="add" size={16} color={colors.highlight} />
              <Text size="c1" className="font-bold text-white">
                Kharch
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      <AppContainer className="flex-1 pt-4">
        {/* Segmented Tabs */}
        <View className="mb-4 flex-row rounded-full border border-border bg-muted p-1">
          {(
            [
              { key: 'galla', label: 'Aaj ka Galla', icon: 'wallet-outline' as const },
              { key: 'expenses', label: 'Kharch', icon: 'receipt-outline' as const },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                className={`min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full ${
                  active ? 'bg-secondary' : 'bg-transparent'
                }`}>
                <Ionicons
                  name={t.icon}
                  size={15}
                  color={active ? colors.highlight : colors.mutedForeground}
                />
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
                if (canViewGalla) void gallaQuery.refetch();
                if (canViewExpenses) {
                  void todayExpQuery.refetch();
                  void listExpQuery.refetch();
                }
              }}
              tintColor={colors.primary}
            />
          }>
          {activeTab === 'galla' ? (
            !canViewGalla ? (
              <AccessDeniedState
                permission={PERMISSIONS.CREATE_BILL}
                title="Galla Access Nahi Hai"
                description="Aaj ka Galla dekhne ya match karne ki permission aapke account par enable nahi hai."
                compact
              />
            ) : (
              <GallaTabContent
                galla={gallaQuery.data}
                isLoading={gallaQuery.isLoading}
                isError={gallaQuery.isError}
                errorMessage={gallaQuery.error?.message}
                onRetry={() => void gallaQuery.refetch()}
                todayExpenses={todayExpQuery.data?.items ?? []}
                todayExpensesTotal={todayExpQuery.data?.total_amount}
                onQuickAddExpense={
                  canAddExpense
                    ? (cat, title) => openAddModal(cat ?? 'tea_misc', title ?? '')
                    : () => undefined
                }
              />
            )
          ) : (
            <>
              {/* Range Pills + Summary (only when user can view expense reports) */}
              {canViewExpenses ? (
                <>
                  <View className="mb-3 flex-row gap-2">
                    {EXPENSE_RANGE_LABELS.map((r) => {
                      const active = expRange === r.key;
                      return (
                        <Pressable
                          key={r.key}
                          onPress={() => setExpRange(r.key)}
                          className={`rounded-full border px-3.5 py-1.5 active:opacity-80 ${
                            active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                          }`}>
                          <Text
                            size="c1"
                            className={`font-bold ${active ? 'text-white' : 'text-foreground'}`}>
                            {r.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-border bg-card p-4">
                    <View>
                      <Text size="c1" variant="muted">
                        Total Kharch ({EXPENSE_RANGE_LABELS.find((x) => x.key === expRange)?.label})
                      </Text>
                      <Text
                        size="h2"
                        className="mt-1 font-bold text-error"
                        style={{ fontVariant: ['tabular-nums'] }}>
                        {formatExpenseMoney(listExpQuery.data?.total_amount)}
                      </Text>
                    </View>
                    {canAddExpense ? (
                      <Pressable
                        onPress={() => openAddModal('tea_misc')}
                        className="flex-row items-center gap-1 rounded-xl bg-emerald-soft px-3.5 py-2.5 active:opacity-80">
                        <Ionicons name="add" size={16} color={colors.primary} />
                        <Text size="c1" className="font-bold text-primary">
                          Kharch Likho
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </>
              ) : null}

              {/* 1-Tap Quick Kharch Shortcuts (only when user can add expenses) */}
              {canAddExpense ? (
                <>
                  <Text size="c1" variant="muted" className="mb-2 font-semibold">
                    Jaldi add karein (1-tap)
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-4"
                    contentContainerStyle={{ gap: 8 }}>
                    {quickShortcuts.map((cat) => (
                      <Pressable
                        key={cat.key}
                        onPress={() => openAddModal(cat.key, cat.label)}
                        className="flex-row items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 active:opacity-75">
                        <Ionicons name={cat.icon} size={15} color={colors.primary} />
                        <Text size="c1" className="font-semibold text-foreground">
                          {cat.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}

              {!canViewExpenses ? (
                <AccessDeniedState
                  permission={PERMISSIONS.VIEW_REPORTS}
                  title="Kharch List Hidden Hai"
                  description={
                    canAddExpense
                      ? 'Aap upar se naya kharch add kar sakte hain — poori kharch list aur total sirf owner dekh sakte hain.'
                      : 'Kharch list dekhne ki permission aapke account par enable nahi hai.'
                  }
                  compact
                />
              ) : listExpQuery.isLoading ? (
                <LoadingState title={t('loading.expenses')} />
              ) : listExpQuery.isError ? (
                <View className="items-center gap-3 rounded-2xl border border-error/30 bg-error-soft p-5">
                  <Ionicons name="alert-circle-outline" size={28} color={colors.error} />
                  <Text size="p2" className="text-center font-bold text-foreground">
                    Kharch list load nahi ho payi
                  </Text>
                  <Text size="c1" variant="muted" className="text-center">
                    {listExpQuery.error?.message || 'Dobara try karein.'}
                  </Text>
                  <Button
                    label="Dobara Try Karein"
                    variant="secondary"
                    onPress={() => void listExpQuery.refetch()}
                  />
                </View>
              ) : (listExpQuery.data?.items ?? []).length === 0 ? (
                <EmptyState
                  icon="receipt-outline"
                  title="Abhi koi kharch nahi hai"
                  description="Upar se Chai, Auto, ya Bijli tap karke 2 second mein add karein."
                  compact
                />
              ) : (
                (listExpQuery.data?.items ?? []).map((item) => (
                  <ExpenseRow key={item.id} item={item} />
                ))
              )}
            </>
          )}
        </ScrollView>
      </AppContainer>

      <AddExpenseModal
        visible={isAddOpen}
        initialCategory={modalPreset.category}
        initialTitle={modalPreset.title}
        onClose={() => setIsAddOpen(false)}
      />
    </ScreenContainer>
  );
};
