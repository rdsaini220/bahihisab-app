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
import { useProducts } from '@/features/products/api/useProductsApi';
import type { Product } from '@/types/pos';
import { cn } from '@/utils/cn';
import { formatQty } from '@/utils/money';

type StockFilter = 'all' | 'low_stock' | 'out_of_stock' | 'expiring';

const FILTERS: Array<{ key: StockFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'low_stock', label: 'Low Stock' },
  { key: 'out_of_stock', label: 'Out of Stock' },
  { key: 'expiring', label: 'Expiring' },
];

const SafeFlashList = FlashList as unknown as React.ComponentType<FlashListProps<Product>>;

const ProductRow = memo<{ product: Product; onPress: (id: string) => void }>(
  ({ product, onPress }) => {
    const qty = Number(product.stock_qty);
    const threshold = Number(product.low_stock_threshold);
    const isOut = qty <= 0;
    const isLow = !isOut && qty <= threshold;

    return (
      <Pressable
        onPress={() => onPress(product.id)}
        className="mx-4 mb-2.5 flex-row items-center justify-between rounded-2xl border border-border/60 bg-card p-3.5 active:opacity-70">
        <View className="min-w-0 flex-1 pr-3">
          <Text size="p2" numberOfLines={1} className="font-semibold text-foreground">
            {product.name}
          </Text>
          <Text size="c1" variant="muted" className="mt-0.5">
            {product.barcode || 'No barcode'} • {product.unit}
          </Text>
        </View>
        <View className="items-end">
          <MoneyText amount={product.selling_price} size="p2" className="font-bold text-foreground" />
          <View
            className={cn(
              'mt-1 rounded-full px-2 py-0.5',
              isOut ? 'bg-error-soft' : isLow ? 'bg-warning-soft' : 'bg-success-soft'
            )}>
            <Text
              size="c1"
              className={cn(
                'font-semibold',
                isOut ? 'text-error-dark' : isLow ? 'text-warning-dark' : 'text-success-dark'
              )}
              style={{ fontVariant: ['tabular-nums'] }}>
              {formatQty(product.stock_qty)} {product.unit}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  }
);

ProductRow.displayName = 'ProductRow';

interface StockHubScreenProps {
  onAddProduct: () => void;
  onScanBarcode: () => void;
  onSelectProduct: (productId: string) => void;
}

export const StockHubScreen: React.FC<StockHubScreenProps> = ({
  onAddProduct,
  onScanBarcode,
  onSelectProduct,
}) => {
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');

  const query = useProducts({
    search: search.trim() || undefined,
    filter: filter === 'all' ? undefined : filter,
  });

  const renderItem = useCallback(
    ({ item }: { item: Product }) => <ProductRow product={item} onPress={onSelectProduct} />,
    [onSelectProduct]
  );

  const keyExtractor = useCallback((item: Product) => item.id, []);

  return (
    <ScreenContainer>
      <Header
        title={`Inventory (${query.data?.total ?? query.data?.items?.length ?? 0})`}
        rightActions={
          <Pressable
            onPress={onAddProduct}
            className="min-h-10 flex-row items-center gap-1 rounded-full bg-primary px-3.5 py-2 active:opacity-70">
            <Ionicons name="add" size={18} color={colors.white} />
            <Text size="l1" className="font-bold text-white">
              Add
            </Text>
          </Pressable>
        }
      />

      <AppContainer className="gap-3 pb-3 pt-2">
        <View className="flex-row items-center rounded-2xl border border-border bg-muted px-3.5 py-2">
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search products or barcode..."
            placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
            className="ml-2 flex-1 text-sm text-foreground"
          />
          <Pressable onPress={onScanBarcode} hitSlop={8} className="active:opacity-70">
            <Ionicons name="barcode-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <View className="flex-row flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                className={cn(
                  'rounded-full border px-3 py-1.5 active:opacity-70',
                  active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                )}>
                <Text
                  size="c1"
                  className={cn('font-semibold', active ? 'text-primary' : 'text-muted-foreground')}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AppContainer>

      {query.isLoading && !query.isRefetching ? (
        <LoadingState />
      ) : query.isError ? (
        <EmptyState
          type="error"
          title="Could not load products"
          description={query.error?.message || 'Check your connection and retry.'}
          actionLabel="Try Again"
          onAction={() => query.refetch()}
        />
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <EmptyState
          title="No products found"
          description="Add your first product manually or scan a barcode."
        />
      ) : (
        <SafeFlashList
          data={query.data?.items ?? []}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          extraData={isDark}
          contentContainerStyle={tabScrollStyle}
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
