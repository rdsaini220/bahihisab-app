import React, { useCallback } from 'react';
import { routes } from '@/core/navigation/routes';
import { View, FlatList, Pressable, ActivityIndicator, Keyboard, BackHandler } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useSearch } from '../hooks/useSearch';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { Text } from '@/components/ui/atoms/Text';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { GroupCard } from '@/features/groups/components/GroupCard';
import { EmptyState } from '@/components/feedback/EmptyState';

export const SearchScreen: React.FC = () => {
  const router = useRouter();
  const { headerTopPadding, normalScrollStyle } = useSafeAreaPadding();
  const { colors } = useTheme();
  const { query, setQuery, isLoading, hasResults, listData } = useSearch();

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.home);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (router.canGoBack()) return false;
        handleBack();
        return true;
      });
      return () => subscription.remove();
    }, [handleBack, router])
  );

  return (
    <ScreenContainer>
      {/* Search Bar Header */}
      <View
        style={{
          paddingTop: headerTopPadding,
          paddingHorizontal: SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL,
        }}
        className="border-border bg-card flex-row items-center gap-x-2 border-b pb-2">
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="size-12 items-center justify-center rounded-full active:opacity-70">
          <Ionicons name="chevron-back" size={24} color={colors.gray[600]} />
        </Pressable>

        <View className="flex-1">
          <SearchBar
            placeholder="Search groups or friends..."
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
            autoFocus
          />
        </View>
      </View>

      <AppContainer className="bg-background flex-1">
        {isLoading && listData.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : !hasResults ? (
          <View className="py-10">
            <EmptyState
              title="No Search Results"
              description={`We couldn't find any groups or friends matching "${query}".`}
              icon="search-outline"
            />
          </View>
        ) : (
          <FlatList
            data={listData}
            keyExtractor={(item) => {
              if (item.type === 'header') return `header-${item.title}`;
              return `${item.type}-${item.item.id}`;
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={normalScrollStyle}
            renderItem={({ item }) => {
              if (item.type === 'header') {
                return (
                  <View className="pt-4 pb-2">
                    <Text size="s1" className="text-foreground font-extrabold">
                      {item.title}
                    </Text>
                  </View>
                );
              }

              if (item.type === 'group') {
                return (
                  <GroupCard
                    item={item.item}
                    className="bg-transparent px-0"
                    onPress={() => {
                      router.replace(routes.group.detail(item.item.id));
                    }}
                    isLast={item.isLast}
                  />
                );
              }

              // item.type === 'friend'
              return (
                <GroupCard
                  item={item.item}
                  className="bg-transparent px-0"
                  onPress={() => {
                    router.replace(
                      routes.group.detail(item.item.id, {
                        groupType: item.item.group_type,
                        friendId: item.item.friendId,
                        friendPhone: item.item.friend_phone || undefined,
                      })
                    );
                  }}
                  isLast={item.isLast}
                />
              );
            }}
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
