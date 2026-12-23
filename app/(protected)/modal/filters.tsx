import React, { useState } from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@/core/hooks/useTheme';
import { Header } from '@/components/ui/organisms/Header';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';

export default function FiltersModalScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');

  const statuses = ['All', 'You owe', 'You are owed', 'Settled'];
  const categories = ['All', 'Food', 'Rent/Bills', 'Travel', 'Shopping', 'Others'];

  const handleSafeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.home);
    }
  };

  const handleApply = () => {
    handleSafeBack();
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar style={isDark ? "light" : "dark"} />

      <Header
        variant="navigation"
        title="Filter Expenses"
        onBackPress={handleSafeBack}
        rightActions={
          <TouchableOpacity onPress={() => { setStatus('All'); setCategory('All'); }} className="px-1 active:opacity-75">
            <Text variant="muted" size="p2" className="font-semibold">Reset</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-6 pt-6">
        {/* Status */}
        <View className="mb-6">
          <Text variant="default" size="p2" className="font-semibold mb-3 ml-1">By Settlement Status</Text>
          <View className="flex-row flex-wrap">
            {statuses.map((item) => {
              const isSelected = status === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setStatus(item)}
                  className={`px-5 py-3 rounded-full mr-3 mb-3 border ${isSelected ? 'bg-primary/10 border-primary' : 'bg-card border-border' }`}
                >
                  <Text
                    variant={isSelected ? 'primary' : 'muted'}
                    size="p2"
                    className="font-semibold"
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Category */}
        <View className="mb-8">
          <Text variant="default" size="p2" className="font-semibold mb-3 ml-1">By Spending Category</Text>
          <View className="flex-row flex-wrap">
            {categories.map((item) => {
              const isSelected = category === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setCategory(item)}
                  className={`px-5 py-3 rounded-full mr-3 mb-3 border ${isSelected ? 'bg-primary/10 border-primary' : 'bg-card border-border' }`}
                >
                  <Text
                    variant={isSelected ? 'primary' : 'muted'}
                    size="p2"
                    className="font-semibold"
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* CTA */}
        <Button
          variant="primary"
          label="Apply Filters"
          onPress={handleApply}
          className="w-full mt-4 mb-10"
        />
      </ScrollView>
    </View>
  );
}
