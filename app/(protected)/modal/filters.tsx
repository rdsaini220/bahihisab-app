import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Header } from '@/components/ui/organisms/Header';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';

const STOCK_FILTERS = ['All', 'In Stock', 'Low Stock', 'Expiring Soon', 'Out of Stock'] as const;
const PAYMENT_FILTERS = ['All', 'UPI', 'Cash', 'Udhar', 'Card'] as const;

export default function FiltersModalScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const [stockFilter, setStockFilter] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');

  const handleSafeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.stock);
    }
  };

  return (
    <View className="bg-background flex-1">
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Header
        variant="navigation"
        title="Filter Inventory & Bills"
        onBackPress={handleSafeBack}
        rightActions={
          <TouchableOpacity
            onPress={() => {
              setStockFilter('All');
              setPaymentFilter('All');
            }}
            className="px-1 active:opacity-75">
            <Text variant="muted" size="p2" className="font-semibold">
              Reset
            </Text>
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-6 pt-6">
        <View className="mb-6">
          <Text size="p2" className="mb-3 ml-1 font-semibold">
            By Stock Status
          </Text>
          <View className="flex-row flex-wrap">
            {STOCK_FILTERS.map((item) => {
              const isSelected = stockFilter === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setStockFilter(item)}
                  className={`mr-3 mb-3 rounded-full border px-5 py-3 ${
                    isSelected ? 'bg-emerald-soft border-primary' : 'bg-card border-border'
                  }`}>
                  <Text
                    variant={isSelected ? 'primary' : 'muted'}
                    size="p2"
                    className="font-semibold">
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View className="mb-8">
          <Text size="p2" className="mb-3 ml-1 font-semibold">
            By Payment Mode
          </Text>
          <View className="flex-row flex-wrap">
            {PAYMENT_FILTERS.map((item) => {
              const isSelected = paymentFilter === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setPaymentFilter(item)}
                  className={`mr-3 mb-3 rounded-full border px-5 py-3 ${
                    isSelected ? 'bg-emerald-soft border-primary' : 'bg-card border-border'
                  }`}>
                  <Text
                    variant={isSelected ? 'primary' : 'muted'}
                    size="p2"
                    className="font-semibold">
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Button
          variant="primary"
          label="Apply Filters"
          onPress={handleSafeBack}
          className="mt-4 mb-10 w-full"
        />
      </ScrollView>
    </View>
  );
}
