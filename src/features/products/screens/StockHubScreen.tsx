import React, { memo, useCallback, useState } from 'react';
import { Image, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useSearchQuery } from '@/core/hooks/useDebounce';
import { useInventoryMode } from '@/core/hooks/useInventoryMode';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useProducts } from '@/features/products/api/useProductsApi';
import { ImportProductsModal } from '@/features/products/components/ImportProductsModal';
import type { Product } from '@/types/pos';
import { cn } from '@/utils/cn';
import { formatQty } from '@/utils/money';

type StockFilter = 'all' | 'service' | 'product' | 'low_stock' | 'out_of_stock' | 'expiring';

const BASE_FILTERS: Array<{ key: StockFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'low_stock', label: 'Low Stock' },
  { key: 'out_of_stock', label: 'Out of Stock' },
  { key: 'expiring', label: 'Expiring' },
];

const SafeFlashList = FlashList as unknown as React.ComponentType<FlashListProps<Product>>;

const ProductRow = memo<{
  product: Product;
  iconColor: string;
  isBillingOnly: boolean;
  isFlexible: boolean;
  onPress: (id: string) => void;
}>(({ product, iconColor, isBillingOnly, isFlexible, onPress }) => {
    const { t } = useTranslation();
    const isService = product.item_type === 'service';
    const qty = Number(product.stock_qty);
    const threshold = Number(product.low_stock_threshold);
    const isNegative = !isService && !isBillingOnly && qty < 0;
    const isOut = !isService && !isBillingOnly && qty <= 0;
    const isLow = !isService && !isBillingOnly && !isOut && qty <= threshold;

    return (
      <Pressable
        onPress={() => onPress(product.id)}
        className="mx-4 mb-2.5 flex-row items-center gap-3 rounded-xl border border-border bg-card p-3 active:opacity-75">
        <View className="h-11 w-11 shrink-0 overflow-hidden items-center justify-center rounded-xl border border-border bg-background">
          {product.image_url ? (
            <Image
              source={{ uri: product.image_url }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <Ionicons
              name={isService ? 'build-outline' : product.is_loose_item ? 'scale-outline' : 'cube-outline'}
              size={20}
              color={iconColor}
            />
          )}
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
        {isBillingOnly ? (
          <View className="rounded-full bg-muted px-2.5 py-1">
            <Text size="c1" variant="muted" className="font-semibold uppercase">
              {product.unit}
            </Text>
          </View>
        ) : (
          <View
            className={cn(
              'rounded-full px-2.5 py-1',
              isService
                ? 'bg-info-soft'
                : isNegative
                  ? isFlexible
                    ? 'bg-warning-soft'
                    : 'bg-error-soft'
                  : isOut
                    ? 'bg-error-soft'
                    : isLow
                      ? 'bg-warning-soft'
                      : 'bg-emerald-soft'
            )}>
            <Text
              size="c1"
              className={cn(
                'font-bold',
                isService
                  ? 'text-info-dark dark:text-primary'
                  : isNegative
                    ? isFlexible
                      ? 'text-warning-dark dark:text-warning'
                      : 'text-error-dark'
                    : isOut
                      ? 'text-error-dark'
                      : isLow
                        ? 'text-warning-dark'
                        : 'text-primary'
              )}
              style={{ fontVariant: ['tabular-nums'] }}>
              {isService
                ? 'Service'
                : isNegative
                  ? t('inventoryMode.pendingPurchaseTag', { qty: formatQty(product.stock_qty) })
                  : isOut
                    ? t('inventoryMode.outOfStockTag')
                    : t('inventoryMode.leftTag', { qty: formatQty(product.stock_qty) })}
            </Text>
          </View>
        )}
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
  const { t } = useTranslation();
  const { tabScrollStyle } = useSafeAreaPadding();
  const vertical = useVerticalConfig();
  const { isBillingOnly, isFlexible } = useInventoryMode();
  const [search, setSearch] = useState('');
  const debouncedSearch = useSearchQuery(search);
  const [filter, setFilter] = useState<StockFilter>('all');
  const [importOpen, setImportOpen] = useState(false);

  const filters = isBillingOnly
    ? vertical.supportsServices
      ? [
          { key: 'all' as StockFilter, label: 'All' },
          { key: 'product' as StockFilter, label: vertical.key === 'mechanic' ? 'Parts' : 'Items' },
          { key: 'service' as StockFilter, label: 'Services' },
        ]
      : []
    : vertical.supportsServices
      ? [
          { key: 'all' as StockFilter, label: 'All' },
          { key: 'product' as StockFilter, label: vertical.key === 'mechanic' ? 'Parts' : 'Items' },
          { key: 'service' as StockFilter, label: 'Services' },
          { key: 'low_stock' as StockFilter, label: 'Low Stock' },
        ]
      : vertical.supportsExpiry
        ? BASE_FILTERS
        : BASE_FILTERS.filter((f) => f.key !== 'expiring');

  const query = useProducts({
    search: debouncedSearch || undefined,
    item_type: filter === 'service' || filter === 'product' ? filter : undefined,
    filter:
      !isBillingOnly && (filter === 'low_stock' || filter === 'out_of_stock' || filter === 'expiring')
        ? filter
        : undefined,
  });

  const renderItem = useCallback(
    ({ item }: { item: Product }) => (
      <ProductRow
        product={item}
        iconColor={isDark ? colors.highlight : colors.secondary}
        isBillingOnly={isBillingOnly}
        isFlexible={isFlexible}
        onPress={onSelectProduct}
      />
    ),
    [colors.highlight, colors.secondary, isBillingOnly, isDark, isFlexible, onSelectProduct]
  );

  const keyExtractor = useCallback((item: Product) => item.id, []);

  const headerBaseTitle = isBillingOnly ? t('inventoryMode.itemsAndRatesTitle') : vertical.stockTabTitle;

  return (
    <ScreenContainer>
      <Header
        title={`${headerBaseTitle} (${query.data?.total ?? query.data?.items?.length ?? 0})`}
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
        <SearchBar
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
          placeholder="Search name or scan barcode"
          rightIcon="barcode-outline"
          onRightIconPress={onScanBarcode}
        />

        <View className="flex-row flex-wrap gap-2">
          {filters.map((f) => {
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
            title={
              vertical.key === 'mechanic'
                ? 'No parts or services yet'
                : vertical.key === 'autoparts'
                  ? 'No spare parts yet'
                  : 'No products found'
            }
            description={
              vertical.supportsServices
                ? 'Add your first spare part or labor service to start billing.'
                : 'Add your first product manually or scan a barcode.'
            }
            actionLabel={vertical.key === 'mechanic' ? '+ Add Part / Service' : '+ Add Product'}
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
