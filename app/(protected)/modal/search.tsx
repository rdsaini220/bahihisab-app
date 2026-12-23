import React, { useMemo, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { Header } from '@/components/ui/organisms/Header';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { MoneyText } from '@/components/pos/MoneyText';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { useProducts } from '@/features/products/api/useProductsApi';
import type { Product } from '@/types/pos';

export default function SearchModalScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [query, setQuery] = useState('');
  const { data } = useProducts(query.trim() ? { search: query.trim() } : undefined);

  const items = useMemo<Product[]>(() => data?.items ?? [], [data?.items]);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.home);
    }
  };

  return (
    <View className="bg-background flex-1">
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Header variant="navigation" title="Search Products" onBackPress={handleClose} />
      <View className="px-4 pt-3 pb-2">
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, barcode or SKU..."
          autoFocus
        />
      </View>
      <FlashList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() =>
              router.replace(routes.products.form({ productId: item.id }))
            }
            activeOpacity={0.7}
            className="border-border bg-card mb-2 flex-row items-center justify-between rounded-xl border p-3.5">
            <View className="flex-1 pr-3">
              <Text size="p1" className="font-semibold" numberOfLines={1}>
                {item.name}
              </Text>
              <Text variant="muted" size="l2">
                {item.barcode ? `#${item.barcode} • ` : ''}Stock: {item.stock_qty} {item.unit}
              </Text>
            </View>
            <View className="items-end">
              <MoneyText amount={item.selling_price} size="p1" className="font-bold" />
              <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
