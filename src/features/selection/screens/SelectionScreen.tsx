import React, { useEffect, useCallback, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Animated,
  Easing,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Header } from '@/components/ui/organisms/Header';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';

import { CreateVirtualUserModal } from '../components/CreateVirtualUserModal';
import { SelectionListSkeleton } from '../components/SelectionListSkeleton';
import { SelectionItemCell } from '../components/SelectionItemCell';
import { PermissionRequiredCard } from '../components/PermissionRequiredCard';
import { AddOfflineFriendCard } from '../components/AddOfflineFriendCard';
import { ContextActionCards } from '../components/ContextActionCards';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { AddFriendConfirmModal } from '../components/AddFriendConfirmModal';
import { useSelectionLogic } from '../hooks/useSelectionLogic';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { colors } from '@/core/theme/colors';
import { UnifiedSelectionItem } from '../types';
import { AppContact } from '@/core/store/contact.store';

/**
 * SelectionScreen view component.
 * Layout rendering of categories lists, horizontal selection bar, and action dialogs.
 * Business logic, filter data, and selection states are managed by `useSelectionLogic`.
 */
export const SelectionScreen: React.FC = () => {
  const router = useRouter();
  const { colors: themeColors } = useTheme();
  const { normalScrollPadding } = useSafeAreaPadding();
  const listRef = useRef<FlatList<UnifiedSelectionItem>>(null);

  // Pull all business logic and state from the custom hook
  const {
    search,
    setSearch,
    debouncedSearch,
    showVirtualModal,
    setShowVirtualModal,
    confirmInviteContact,
    setConfirmInviteContact,
    selectedMap,
    isCreatingFriend,
    contacts,
    isSyncingContacts,
    isLoadingFriends,
    isLoadingGroups,
    permissionGranted,
    ensurePermission,
    listData,
    isMultiSelect,
    showVirtualUserOption,
    showGroups,
    showContacts,
    showFriends,
    getHeaderTitle,
    handleConfirmAddFriend,
    handleToggleSelection,
    handleDone,
    handleVirtualUserCreated,
    handleSyncContacts,
    limit,
    showLimitModal,
    setShowLimitModal,
    isAddingMembers,
  } = useSelectionLogic();

  // Spin animation for the sync icon while syncing
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isSyncingContacts) {
      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinAnim.stopAnimation();
      spinAnim.setValue(0);
    }
  }, [isSyncingContacts, spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Scroll to top when search query is typed or cleared
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollToOffset({ offset: 0, animated: false });
    }
  }, [debouncedSearch]);

  // Stable renderItem to prevent re-evaluation of items that didn't change
  const renderItem = useCallback(({ item }: { item: UnifiedSelectionItem }) => {
    if (item.type === 'header') {
      return (
        <View className="bg-background py-1.5 pt-3 ml-1">
          <Text className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            {item.title}
          </Text>
        </View>
      );
    }

    const isGroup = item.type === 'group';
    const cellData = item.type === 'group' ? item.data : item.data;
    const key = isGroup ? `group-${cellData.id}` : `contact-${(cellData as AppContact).phone}`;
    const isSelected = selectedMap.has(key);

    return (
      <SelectionItemCell
        item={item}
        isSelected={isSelected}
        isMultiSelect={isMultiSelect}
        onPress={handleToggleSelection}
        colorsList={colors}
      />
    );
  }, [selectedMap, isMultiSelect, handleToggleSelection]);

  // Header Right Action: Sync Button
  const rightActions = showContacts ? (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => handleSyncContacts(true)}
      disabled={isSyncingContacts}
      accessibilityLabel="Sync Contacts"
      accessibilityRole="button"
      className="w-9 h-9 items-center justify-center rounded-full bg-primary/10 border border-primary/20 active:bg-primary/20"
    >
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <Ionicons name="sync-outline" size={18} color={themeColors.primary} />
      </Animated.View>
    </TouchableOpacity>
  ) : null;

  return (
    <ScreenContainer>
      <Header
        title={getHeaderTitle()}
        showBackButton
        onBackPress={isAddingMembers ? () => {} : undefined}
        rightActions={rightActions}
      />

      <AppContainer className="flex-1 pt-4">
        {/* Search Bar */}
        <SearchBar
          placeholder="Search name or number..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
          className="mb-2 bg-card"
        />

        {/* Pinned Selected List (Horizontal Avatar Tray) */}
        {isMultiSelect && selectedMap.size > 0 && (
          <View className="mb-2">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4 }}
              className="flex-row py-1"
            >
              {Array.from(selectedMap.values()).map((item) => {
                const isGroup = 'group_type' in item;
                const key = isGroup ? `group-${item.id}` : `contact-${item.phone}`;
                const name = item.name;
                const firstName = name.split(' ')[0];
                const avatar = isGroup ? item.avatar?.url : item.avatar;

                return (
                  <View key={key} className="items-center mr-3 relative w-14">
                    <View className="relative">
                      <Avatar source={avatar} name={name} size="lg" />
                      <TouchableOpacity
                        onPress={() => handleToggleSelection(item, isGroup ? 'group' : 'contact')}
                        disabled={isAddingMembers}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-card border border-border rounded-full items-center justify-center active:opacity-70"
                      >
                        <Ionicons name="close" size={12} color={colors.gray[600]} />
                      </TouchableOpacity>
                    </View>
                    <Text className="text-[10px] text-muted-foreground mt-1 text-center" numberOfLines={1}>
                      {firstName}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 1. Contacts Permission Allow Box */}
        {showContacts && !permissionGranted && (
          <PermissionRequiredCard
            onAllow={() => ensurePermission(true)}
            primaryColor={themeColors.primary}
          />
        )}

        {/* 2. Create Virtual Offline User Option / Create Group */}
        {showVirtualUserOption && (
          showGroups ? (
            <ContextActionCards
              onAddFriend={() => setShowVirtualModal(true)}
              onCreateGroup={() => {
                router.push({
                  pathname: routes.group.create as any,
                  params: { returnToTransaction: 'true' },
                });
              }}
              primaryColor={themeColors.primary}
              chevronColor={colors.gray[400]}
            />
          ) : (
            <AddOfflineFriendCard
              onPress={() => setShowVirtualModal(true)}
              primaryColor={themeColors.primary}
              chevronColor={colors.gray[400]}
            />
          )
        )}

        {/* Loading indicators / List Rendering */}
        {((showContacts && isSyncingContacts && contacts.length === 0) || (showFriends && isLoadingFriends)) ? (
          <SelectionListSkeleton />
        ) : (
          /* Entities list rendering using optimized FlatList */
          <View className="flex-1 min-h-[200px]">
            <FlatList
              ref={listRef}
              data={listData}
              keyExtractor={(item) => {
                if (item.type === 'header') return `header-${item.title}`;
                const dataId = (item.data as { id?: string; phone?: string })?.id || (item.data as { phone?: string })?.phone || '';
                const section = (item as { section?: string })?.section || '';
                return `${section}-${item.type}-${dataId}`;
              }}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: isMultiSelect ? normalScrollPadding + 72 : normalScrollPadding }}
              refreshControl={
                <RefreshControl
                  refreshing={isSyncingContacts || isLoadingGroups}
                  onRefresh={() => handleSyncContacts(true)}
                  tintColor={themeColors.primary}
                  colors={[themeColors.primary]}
                />
              }
              ListEmptyComponent={
                <View className="py-14 items-center justify-center px-4">
                  <View className="w-14 h-14 rounded-full bg-muted/60 items-center justify-center mb-3">
                    <Ionicons
                      name={search ? 'search-outline' : 'people-outline'}
                      size={28}
                      color={colors.gray[400]}
                    />
                  </View>
                  <Text className="text-foreground font-bold text-sm text-center">
                    {search ? 'No matching contacts found' : 'No Contacts Available'}
                  </Text>
                  <Text className="text-muted-foreground text-xs text-center mt-1.5 max-w-[260px] leading-4">
                    {search
                      ? `No contacts or friends matching "${search}".`
                      : 'You don\'t have any saved contacts on this device. You can add a friend using the card above or sync contacts from your phone.'}
                  </Text>
                  {showContacts && !search && (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleSyncContacts(true)}
                      disabled={isSyncingContacts}
                      className="mt-4 flex-row items-center px-4 py-2.5 rounded-full bg-primary/10 border border-primary/20 active:bg-primary/20"
                    >
                      <Animated.View style={{ transform: [{ rotate: spin }] }}>
                        <Ionicons name="sync-outline" size={16} color={themeColors.primary} />
                      </Animated.View>
                      <Text className="ml-2 text-primary text-xs font-bold">
                        {isSyncingContacts ? 'Syncing...' : 'Sync Contacts'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              }
            />
          </View>
        )}
      </AppContainer>

      {/* Done Button Footer (For Multi-Select Mode) */}
      {isMultiSelect && selectedMap.size > 0 && (
        <ScreenFooter variant="card" className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <View className="flex-row items-center mr-2">
              {Array.from(selectedMap.values())
                .slice(0, 3)
                .map((item, idx) => (
                  <View key={idx} className={idx > 0 ? '-ml-3' : ''}>
                    <Avatar
                      source={'group_type' in item ? item.avatar?.url : item.avatar}
                      name={item.name}
                      size="sm"
                    />
                  </View>
                ))}
              {selectedMap.size > 3 && (
                <View className="w-8 h-8 rounded-full bg-muted border-2 border-card justify-center items-center -ml-3">
                  <Text className="text-[10px] font-bold text-muted-foreground">
                    +{selectedMap.size - 3}
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-foreground text-xs font-semibold">
              {selectedMap.size} selected
            </Text>
          </View>
          <View className="w-[140px]">
            <Button
              label="Done"
              onPress={handleDone}
              loading={isAddingMembers}
              disabled={isAddingMembers}
            />
          </View>
        </ScreenFooter>
      )}

      {/* 3. Create Virtual Offline User Modal */}
      <CreateVirtualUserModal
        isOpen={showVirtualModal}
        onClose={() => setShowVirtualModal(false)}
        onCreated={handleVirtualUserCreated}
      />

      {/* 4. Add Direct Friend Confirmation Dialog */}
      <AddFriendConfirmModal
        visible={!!confirmInviteContact}
        contact={confirmInviteContact}
        onClose={() => setConfirmInviteContact(null)}
        onConfirm={handleConfirmAddFriend}
        isLoading={isCreatingFriend}
      />

      {/* Limit Reached Modal */}
      <AppModal
        visible={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        title="Limit Reached"
      >
        <View className="w-full items-center">
          <Text size="p1" variant="muted" className="mb-4 leading-5">
            {limit && limit < 20
              ? `The maximum limit for a group is 20 members. This group already has ${20 - limit} members, so you can select at most ${limit} more.`
              : 'The maximum limit for a group is 20 members. You can select a maximum of 20 members.'}
          </Text>
          <View className='w-full flex-row justify-end'>
            <Button
              label="OK"
              onPress={() => setShowLimitModal(false)}
              className='w-20'
            />
          </View>
        </View>
      </AppModal>
    </ScreenContainer>
  );
};
