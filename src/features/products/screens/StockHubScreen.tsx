import React, { memo, useCallback, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useProducts } from '@/features/products/api/useProductsApi';
import { ImportProductsModal } from '@/features/products/components/ImportProductsModal';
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

const ProductRow = memo<{ product: Product; iconColor: string; onPress: (id: string) => void }>(
  ({ product, iconColor, onPress }) => {
    const qty = Number(product.stock_qty);
    const threshold = Number(product.low_stock_threshold);
    const isOut = qty <= 0;
    const isLow = !isOut && qty <= threshold;

    return (
      <Pressable
        onPress={() => onPress(product.id)}
        className="mx-4 mb-2.5 flex-row items-center gap-3 rounded-xl border border-border bg-card p-3 active:opacity-75">
        <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background">
          <Ionicons
            name={product.is_loose_item ? 'scale-outline' : 'cube-outline'}
            size={20}
            color={iconColor}
          />
        </View>
        <View className="min-w-0 flex-1 pr-2">
          <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
            {product.name}
          </Text>
          <View className="mt-0.5 flex-row items-center gap-2">
            <MoneyText amount={product.selling_price} size="p2" className="font-bold text-foreground" />
            {product.wholesale_price ? (
              <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                • Whl ₹{Number(product.wholesale_price).toFixed(0)}
              </Text>
            ) : null}
          </View>
        </View>
        <View
          className={cn(
            'rounded-full px-2.5 py-1',
            isOut ? 'bg-error-soft' : isLow ? 'bg-warning-soft' : 'bg-emerald-soft'
          )}>
          <Text
            size="c1"
            className={cn(
              'font-bold',
              isOut ? 'text-error-dark' : isLow ? 'text-warning-dark' : 'text-primary'
            )}
            style={{ fontVariant: ['tabular-nums'] }}>
            {isOut ? 'Out' : `${formatQty(product.stock_qty)} left`}
          </Text>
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
  const [importOpen, setImportOpen] = useState(false);

  const query = useProducts({
    search: search.trim() || undefined,
    filter: filter === 'all' ? undefined : filter,
  });

  const renderItem = useCallback(
    ({ item }: { item: Product }) => (
      <ProductRow
        product={item}
        iconColor={isDark ? colors.highlight : colors.secondary}
        onPress={onSelectProduct}
      />
    ),
    [colors.highlight, colors.secondary, isDark, onSelectProduct]
  );

  const keyExtractor = useCallback((item: Product) => item.id, []);

  return (
    <ScreenContainer>
      <Header
        title={`Inventory (${query.data?.total ?? query.data?.items?.length ?? 0})`}
        showBackButton={false}
        rightActions={
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setImportOpen(true)}
              accessibilityLabel="Import products CSV or Excel"
              className="h-9 w-9 items-center justify-center rounded-full border border-border bg-card active:opacity-75">
              <Ionicons name="cloud-upload-outline" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={onAddProduct}
              className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-4 active:opacity-80">
              <Ionicons name="add" size={16} color={colors.highlight} />
              <Text size="c1" className="font-bold text-white">
                Add
              </Text>
            </Pressable>
          </View>
        }
      />

      <AppContainer className="gap-3 pb-3 pt-4">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search name or scan barcode"
          leftIcon="search-outline"
          rightIcon="barcode-outline"
          onRightIconPress={onScanBarcode}
          className="min-h-12 rounded-full"
        />

        <View className="flex-row flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 active:opacity-75',
                  active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                )}>
                <Text
                  size="c1"
                  className={cn('font-bold', active ? 'text-white' : 'text-muted-foreground')}>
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
        <AppContainer className="pt-2">
          <EmptyState
            type="error"
            title="Could not load products"
            description={query.error?.message || 'Check your connection and retry.'}
            actionLabel="Try Again"
            onAction={() => query.refetch()}
          />
        </AppContainer>
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <AppContainer className="pt-2">
          <EmptyState
            icon="cube-outline"
            title="No products found"
            description="Add your first product manually or scan a barcode."
            actionLabel="+ Add Product"
            onAction={onAddProduct}
          />
        </AppContainer>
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
      <ImportProductsModal visible={importOpen} onClose={() => setImportOpen(false)} />
    </ScreenContainer>
  );
};
