import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Keyboard, Modal, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppContainer } from '@/components/ui/templates/AppContainer';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { FilterChipBar, FilterChipOption } from '@/components/ui/molecules/FilterChipBar';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { SelectionItemCell } from '@/features/selection/components/SelectionItemCell';
import { SelectionListSkeleton } from '@/features/selection/components/SelectionListSkeleton';
import { UnifiedSelectionItem } from '@/features/selection/types';
import { AppContact } from '@/core/store/contact.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useDebounce } from '@/core/hooks/useDebounce';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';
import { GroupItem, MyGroupItem } from '@/features/groups/types';
import { FriendItem } from '@/features/friends/types';

type SpaceTab = 'ALL' | 'GROUPS' | 'FRIENDS';

interface GroupFriendPickerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedGroupId?: string;
  onSelectGroupId: (groupId?: string) => void;
  groupsList: MyGroupItem[];
  friendsList: FriendItem[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

export const GroupFriendPickerModal: React.FC<GroupFriendPickerModalProps> = ({
  visible,
  onClose,
  selectedGroupId,
  onSelectGroupId,
  groupsList,
  friendsList,
  isLoading = false,
  onRefresh,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { normalScrollPadding } = useSafeAreaPadding();

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<SpaceTab>('ALL');
  const debouncedSearch = useDebounce(search, 150);

  const mutedIconHex = isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground;

  const friendsWithReminderContext = useMemo(
    () => friendsList.filter((f) => Boolean(f.friend_group_id)),
    [friendsList]
  );

  const tabOptions = useMemo<FilterChipOption<SpaceTab>[]>(
    () => [
      { value: 'ALL', label: 'All', count: groupsList.length + friendsWithReminderContext.length },
      { value: 'GROUPS', label: 'Groups', count: groupsList.length },
      { value: 'FRIENDS', label: 'Friends', count: friendsWithReminderContext.length },
    ],
    [groupsList.length, friendsWithReminderContext.length]
  );

  const listData = useMemo<UnifiedSelectionItem[]>(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const items: UnifiedSelectionItem[] = [];

    if (activeTab === 'ALL' || activeTab === 'GROUPS') {
      const filteredGroups = groupsList.filter((g) => {
        if (!query) return true;
        return (
          g.name.toLowerCase().includes(query) ||
          (g.display_title?.toLowerCase().includes(query) ?? false)
        );
      });

      if (filteredGroups.length > 0) {
        items.push({ type: 'header', title: 'Groups' });
        filteredGroups.forEach((g) => {
          items.push({ type: 'group', data: g, section: 'groups' });
        });
      }
    }

    if (activeTab === 'ALL' || activeTab === 'FRIENDS') {
      const filteredFriends = friendsWithReminderContext.filter((f) => {
        if (!query) return true;
        return (
          (f.name?.toLowerCase().includes(query) ?? false) || (f.phone?.includes(query) ?? false)
        );
      });

      if (filteredFriends.length > 0) {
        items.push({ type: 'header', title: 'Friends' });
        filteredFriends.forEach((f) => {
          items.push({
            type: 'friend',
            data: {
              id: f.id,
              name: f.name || 'Friend',
              phone: f.phone || '',
              avatar: f.avatar?.url || undefined,
              friend_group_id: f.friend_group_id,
            },
            section: 'friends',
          });
        });
      }
    }

    return items;
  }, [activeTab, debouncedSearch, groupsList, friendsWithReminderContext]);

  const handleSelectItem = useCallback(
    (item: AppContact | GroupItem | MyGroupItem, type: 'group' | 'friend' | 'contact') => {
      Keyboard.dismiss();
      if (type === 'group') {
        const grp = item as GroupItem | MyGroupItem;
        onSelectGroupId(grp.id);
        onClose();
        return;
      }
      if (type === 'friend') {
        const friendWithGroup = item as AppContact & { friend_group_id?: string };
        if (friendWithGroup.friend_group_id) {
          onSelectGroupId(friendWithGroup.friend_group_id);
          onClose();
        }
      }
    },
    [onSelectGroupId, onClose]
  );

  const handleSelectAll = useCallback(() => {
    Keyboard.dismiss();
    onSelectGroupId(undefined);
    onClose();
  }, [onSelectGroupId, onClose]);

  const renderItem = useCallback(
    ({ item }: { item: UnifiedSelectionItem }) => {
      if (item.type === 'header') {
        return (
          <View className="bg-background ml-1 py-1.5 pt-3">
            <Text className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
              {item.title}
            </Text>
          </View>
        );
      }

      const itemGroupId =
        item.type === 'group'
          ? item.data.id
          : item.type === 'friend'
            ? item.data.friend_group_id
            : undefined;
      const isSelected = Boolean(selectedGroupId && itemGroupId === selectedGroupId);

      return (
        <SelectionItemCell
          item={item}
          isSelected={isSelected}
          isMultiSelect={false}
          onPress={handleSelectItem}
          colorsList={colors}
        />
      );
    },
    [selectedGroupId, handleSelectItem]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View
        className="bg-background flex-1"
        style={{
          paddingTop: insets.top > 0 ? insets.top + 8 : 18,
          paddingBottom: Math.max(insets.bottom, 16),
        }}>
        {/* DatePickerModal-style PageSheet Header: Bold title left + Circular X close right */}
        <View className="flex-row items-center justify-between px-5 pb-3">
          <View className="min-w-0 flex-1 pr-3">
            <Text size="s2" numberOfLines={1} className="text-foreground font-bold">
              Groups & Friends
            </Text>
            <Text size="l2" variant="muted" numberOfLines={1} className="mt-0.5">
              Select a group or friend to filter reminders
            </Text>
          </View>

          <View className="flex-row items-center gap-x-2">
            {selectedGroupId && (
              <AppPressable
                onPress={handleSelectAll}
                className="border-border bg-muted overflow-hidden rounded-full border px-3 py-1.5">
                <Text size="l2" className="text-foreground font-semibold">
                  All
                </Text>
              </AppPressable>
            )}
            <AppPressable
              onPress={onClose}
              hitSlop={8}
              className="bg-muted h-8 w-8 items-center justify-center rounded-full">
              <Ionicons
                name="close"
                size={20}
                color={isDark ? colors.white : themeColors.foreground}
              />
            </AppPressable>
          </View>
        </View>

        <AppContainer className="flex-1 pt-1">
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search groups or friends..."
          />

          <View className="-mx-4 mt-1">
            <FilterChipBar options={tabOptions} selectedValue={activeTab} onSelect={setActiveTab} />
          </View>

          {/* All Groups & Friends option mirroring SelectionItemCell row rhythm */}
          <AppPressable
            onPress={handleSelectAll}
            className={cn(
              'mt-1 mb-1 flex-row items-center justify-between overflow-hidden rounded-md border p-3',
              !selectedGroupId ? 'border-primary/30 bg-primary/10' : 'bg-muted border-transparent'
            )}>
            <View className="flex-row items-center gap-x-3">
              <View className="bg-primary-soft h-10 w-10 items-center justify-center rounded-full">
                <Ionicons name="layers-outline" size={18} color={themeColors.primary} />
              </View>
              <View>
                <Text
                  className={cn(
                    'text-sm font-bold',
                    !selectedGroupId ? 'text-primary' : 'text-foreground'
                  )}>
                  All Groups & Friends
                </Text>
                <Text size="l2" variant="muted" className="mt-0.5">
                  Show reminders across every group and friend
                </Text>
              </View>
            </View>
            {!selectedGroupId ? (
              <Ionicons name="checkmark-circle" size={20} color={themeColors.primary} />
            ) : (
              <Ionicons name="chevron-forward" size={16} color={mutedIconHex} />
            )}
          </AppPressable>

          {isLoading && listData.length === 0 ? (
            <View className="mt-2 flex-1">
              <SelectionListSkeleton />
            </View>
          ) : (
            <FlatList
              data={listData}
              keyExtractor={(item, index) => {
                if (item.type === 'header') return `header-${item.title}`;
                const dataId =
                  item.type === 'group'
                    ? item.data.id
                    : ('friend_group_id' in item.data ? item.data.friend_group_id : undefined) ||
                      item.data.id ||
                      index;
                return `${item.section || 'space'}-${item.type}-${String(dataId)}`;
              }}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: normalScrollPadding }}
              refreshControl={
                onRefresh ? (
                  <RefreshControl
                    refreshing={isLoading}
                    onRefresh={onRefresh}
                    tintColor={themeColors.primary}
                    colors={[themeColors.primary]}
                  />
                ) : undefined
              }
              ListEmptyComponent={
                <View className="items-center justify-center px-4 py-14">
                  <View className="bg-muted mb-3 h-14 w-14 items-center justify-center rounded-full">
                    <Ionicons
                      name={debouncedSearch ? 'search-outline' : 'people-outline'}
                      size={26}
                      color={mutedIconHex}
                    />
                  </View>
                  <Text className="text-foreground text-center text-sm font-bold">
                    {debouncedSearch ? 'No matching group or friend' : 'No groups or friends found'}
                  </Text>
                  <Text className="text-muted-foreground mt-1.5 max-w-[260px] text-center text-xs">
                    {debouncedSearch
                      ? `Nothing matched "${debouncedSearch}".`
                      : 'Create a group or add a friend to filter reminders.'}
                  </Text>
                </View>
              }
            />
          )}
        </AppContainer>
      </View>
    </Modal>
  );
};
