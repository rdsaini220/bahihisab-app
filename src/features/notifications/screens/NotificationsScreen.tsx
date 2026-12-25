import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import { useTheme } from '@/core/hooks/useTheme';

type NotifCategory = 'ALL' | 'UDHAR' | 'STOCK' | 'SYSTEM';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationsPage {
  items: NotificationItem[];
  total: number;
}

interface NotificationsScreenProps {
  onBack: () => void;
}

const CATEGORIES: Array<{ key: NotifCategory; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'UDHAR', label: 'Udhar Due' },
  { key: 'STOCK', label: 'Stock' },
  { key: 'SYSTEM', label: 'System' },
];

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ onBack }) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [category, setCategory] = useState<NotifCategory>('ALL');

  const query = useAppQuery<NotificationsPage>({
    queryKey: ['pos', 'notifications', category],
    endpoint: '/notifications',
    apiOptions: { params: category === 'ALL' ? { limit: 50 } : { category, limit: 50 } },
    policy: 'realtime',
  });

  const markAll = useAppMutation<{ ok: boolean }, void>({
    endpoint: '/notifications/read-all',
    method: 'PATCH',
    invalidateKeys: [['pos', 'notifications']],
    showSuccessToast: true,
    successMessage: 'All marked as read',
  });

  const items = query.data?.items ?? [];

  const renderItem = ({ item }: { item: NotificationItem }) => {
    const typeLower = (item.type ?? '').toLowerCase();
    const isUdhar = typeLower.includes('payment') || typeLower.includes('udhar');
    const isStock = typeLower.includes('stock') || typeLower.includes('budget');
    const accentColor = isUdhar ? colors.warning : isStock ? colors.error : colors.primary;

    return (
      <View
        className={`mb-2.5 overflow-hidden rounded-2xl border border-border bg-card ${
          item.is_read ? 'opacity-80' : ''
        }`}
        style={{ borderLeftWidth: 4, borderLeftColor: accentColor }}>
        <View className="p-3.5">
          <View className="flex-row items-center justify-between gap-2">
            <Text size="p2" numberOfLines={1} className="flex-1 font-bold text-foreground">
              {item.title}
            </Text>
            {!item.is_read && (
              <View className="h-2 w-2 rounded-full bg-primary" />
            )}
          </View>
          <Text size="c1" variant="muted" className="mt-1">
            {item.message}
          </Text>
          <Text size="c1" variant="muted" className="mt-1.5 opacity-70">
            {item.created_at?.slice(0, 10)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer>
      <Header
        title="Notifications"
        onBackPress={onBack}
        rightActions={
          <Pressable
            onPress={() => markAll.mutate(undefined)}
            disabled={markAll.isPending || items.length === 0}
            className="rounded-full bg-emerald-soft px-3 py-1.5 active:opacity-75">
            <Text size="c1" className="font-bold text-primary">
              Mark all read
            </Text>
          </Pressable>
        }
      />
      <AppContainer className="flex-1 pt-3">

        <View className="mb-4 flex-row gap-2">
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => setCategory(c.key)}
                className={`rounded-full border px-3.5 py-1.5 ${
                  active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                }`}>
                <Text
                  size="c1"
                  className={`font-bold ${active ? 'text-white' : 'text-foreground'}`}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {query.isLoading ? (
          <ActivityIndicator className="mt-12" size="large" color={colors.primary} />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={normalScrollStyle}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={query.isRefetching}
                onRefresh={() => void query.refetch()}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <View className="mt-10 items-center rounded-2xl border border-dashed border-border bg-card p-8">
                <Ionicons name="notifications-off-outline" size={36} color={colors.mutedForeground} />
                <Text size="p1" className="mt-2 font-bold text-foreground">
                  All caught up!
                </Text>
                <Text size="c1" variant="muted" className="mt-1 text-center">
                  Udhar due reminders, low stock &amp; system updates appear here.
                </Text>
              </View>
            }
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
