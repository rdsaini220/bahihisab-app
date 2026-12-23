import React, { memo, useCallback, useState } from 'react';
import { Pressable, RefreshControl, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useInvoices } from '@/features/billing/api/useBillingApi';
import type { Invoice } from '@/types/pos';
import { cn } from '@/utils/cn';

const SafeFlashList = FlashList as unknown as React.ComponentType<FlashListProps<Invoice>>;

const InvoiceListRow = memo<{ invoice: Invoice; onPress: (id: string) => void }>(
  ({ invoice, onPress }) => (
    <Pressable
      onPress={() => onPress(invoice.id)}
      className="mx-4 mb-2.5 flex-row items-center justify-between rounded-2xl border border-border/60 bg-card p-3.5 active:opacity-70">
      <View className="min-w-0 flex-1 pr-3">
        <Text
          size="p2"
          className="font-bold text-foreground"
          style={{ fontVariant: ['tabular-nums'] }}>
          {invoice.invoice_number}
        </Text>
        <Text size="c1" variant="muted" className="mt-0.5 capitalize">
          {invoice.customer_name || 'Walk-in'} • {invoice.payment_mode}
        </Text>
      </View>
      <View className="items-end">
        <MoneyText amount={invoice.total_amount} size="p2" className="font-bold text-foreground" />
        <View
          className={cn(
            'mt-1 rounded-full px-2 py-0.5',
            invoice.payment_status === 'paid'
              ? 'bg-success-soft'
              : invoice.payment_status === 'void'
                ? 'bg-error-soft'
                : 'bg-warning-soft'
          )}>
          <Text
            size="c1"
            className={cn(
              'font-semibold capitalize',
              invoice.payment_status === 'paid'
                ? 'text-success-dark'
                : invoice.payment_status === 'void'
                  ? 'text-error-dark'
                  : 'text-warning-dark'
            )}>
            {invoice.payment_status}
          </Text>
        </View>
      </View>
    </Pressable>
  )
);

InvoiceListRow.displayName = 'InvoiceListRow';

interface AllInvoicesScreenProps {
  onSelectInvoice: (invoiceId: string) => void;
}

export const AllInvoicesScreen: React.FC<AllInvoicesScreenProps> = ({ onSelectInvoice }) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [search, setSearch] = useState('');

  const query = useInvoices({ search: search.trim() || undefined, limit: 50 });

  const renderItem = useCallback(
    ({ item }: { item: Invoice }) => (
      <InvoiceListRow invoice={item} onPress={onSelectInvoice} />
    ),
    [onSelectInvoice]
  );

  const keyExtractor = useCallback((item: Invoice) => item.id, []);

  return (
    <ScreenContainer>
      <Header title="All Bills" showBackButton />

      <AppContainer className="pb-3 pt-2">
        <View className="flex-row items-center rounded-2xl border border-border bg-muted px-3.5 py-2">
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search invoice # or customer..."
            placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
            className="ml-2 min-h-8 flex-1 text-sm text-foreground"
          />
        </View>
      </AppContainer>

      {query.isLoading && !query.isRefetching ? (
        <LoadingState />
      ) : query.isError ? (
        <EmptyState
          type="error"
          title="Could not load bills"
          description={query.error?.message || 'Retry shortly.'}
          actionLabel="Retry"
          onAction={() => query.refetch()}
        />
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <EmptyState title="No bills found" description="Create your first bill from Scan & Bill." />
      ) : (
        <SafeFlashList
          data={query.data?.items ?? []}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          extraData={isDark}
          contentContainerStyle={normalScrollStyle}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => query.refetch()}
              colors={[colors.primary]}
              tintColor={isDark ? colors.white : colors.primary}
            />
          }
        />
      )}
    </ScreenContainer>
  );
};
