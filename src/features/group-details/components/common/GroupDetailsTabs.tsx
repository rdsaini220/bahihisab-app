import React, { memo } from 'react';
import { View, Pressable, Keyboard, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface Tab {
  label: string;
  icon: string;
}

interface GroupDetailsTabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabPress: (label: string) => void;
}

export const GroupDetailsTabs = memo(({ tabs, activeTab, onTabPress }: GroupDetailsTabsProps) => {
  const { colors, isDark } = useTheme();
  const mutedTextColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  const renderTabPill = (tab: Tab, stretch: boolean) => {
    const isActive = activeTab === tab.label;
    return (
      <Pressable
        key={tab.label}
        onPress={() => {
          Keyboard.dismiss();
          onTabPress(tab.label);
        }}
        className={cn(
          'will-change-variable flex-row items-center justify-center rounded-md px-2 py-2 active:opacity-80',
          stretch && 'flex-1',
          isActive ? 'bg-card shadow-xs' : 'bg-transparent'
        )}>
        <Ionicons
          name={tab.icon as React.ComponentProps<typeof Ionicons>['name']}
          size={13}
          color={isActive ? colors.primary : mutedTextColor}
          style={{ marginRight: 4 }}
        />
        <Text
          size="c1"
          numberOfLines={1}
          className={cn(
            'will-change-variable tracking-tight',
            isActive ? 'text-primary font-bold' : 'text-muted-foreground font-medium'
          )}>
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  if (tabs.length <= 4) {
    return (
      <View className="bg-card border-border/50 border-b px-4 pt-1.5 pb-2.5">
        <View className="bg-muted border-border/60 flex-row items-center gap-1 rounded-lg border p-1">
          {tabs.map((tab) => renderTabPill(tab, true))}
        </View>
      </View>
    );
  }

  return (
    <View className="bg-card border-border/50 border-b py-2">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 6, alignItems: 'center' }}>
        {tabs.map((tab) => renderTabPill(tab, false))}
      </ScrollView>
    </View>
  );
});

GroupDetailsTabs.displayName = 'GroupDetailsTabs';
