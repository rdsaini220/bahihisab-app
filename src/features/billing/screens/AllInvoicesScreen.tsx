import React, { memo, useCallback, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import {
  DateRangeFilterChips,
  resolveDateRange,
  type DateRangePreset,
} from '@/components/pos/DateRangeFilterChips';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useVerticalConfig } from '@/core/config/verticalConfig';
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
          {invoice.vehicle_number ? ` • ${invoice.vehicle_number}` : ''}
          {invoice.created_at ? ` • ${invoice.created_at.slice(0, 10)}` : ''}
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
  const vertical = useVerticalConfig();
  const [search, setSearch] = useState('');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('all');

  const dateParams = resolveDateRange(datePreset);
  const query = useInvoices({
    doc_type: 'bill',
    search: search.trim() || undefined,
    ...dateParams,
    limit: 50,
  });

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

      <AppContainer className="gap-2.5 pb-3 pt-4">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder={
            vertical.supportsVehicleDetails
              ? 'Search bill #, name, or vehicle no...'
              : 'Search invoice # or customer...'
          }
          leftIcon="search-outline"
          rightIcon={search.length > 0 ? 'close-circle' : undefined}
          onRightIconPress={search.length > 0 ? () => setSearch('') : undefined}
          className="min-h-12 rounded-full"
        />
        <DateRangeFilterChips value={datePreset} onChange={setDatePreset} />
      </AppContainer>

      {query.isLoading && !query.isRefetching ? (
        <LoadingState />
      ) : query.isError ? (
        <AppContainer className="pt-2">
          <EmptyState
            type="error"
            title="Could not load bills"
            description={query.error?.message || 'Retry shortly.'}
            actionLabel="Retry"
            onAction={() => query.refetch()}
          />
        </AppContainer>
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <AppContainer className="pt-2">
          <EmptyState
            icon="receipt-outline"
            title="No bills found"
            description="Create your first bill from Scan & Bill."
          />
        </AppContainer>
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
