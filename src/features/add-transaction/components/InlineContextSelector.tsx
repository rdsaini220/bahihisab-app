import React from 'react';
import { View, FlatList, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { Text } from '@/components/ui/atoms/Text';
import { SelectionItemCell } from '@/features/selection/components/SelectionItemCell';
import { AddFriendConfirmModal } from '@/features/selection/components/AddFriendConfirmModal';
import { CreateVirtualUserModal } from '@/features/selection/components/CreateVirtualUserModal';
import { ContextActionCards } from '@/features/selection/components/ContextActionCards';
import { PermissionRequiredCard } from '@/features/selection/components/PermissionRequiredCard';
import { useSelectionLogic } from '@/features/selection/hooks/useSelectionLogic';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { colors } from '@/core/theme/colors';
import { AppContact } from '@/core/store/contact.store';
import { routes } from '@/core/navigation/routes';

import { useAuthStore } from '@/core/store/auth.store';
import { SelectedContextType, SelectedFriendContext } from '../types';

interface InlineContextSelectorProps {
  onSelect: (item: SelectedContextType) => void;
}

export const InlineContextSelector: React.FC<InlineContextSelectorProps> = ({ onSelect }) => {
  const router = useRouter();
  const { colors: themeColors } = useTheme();
  const { normalScrollPadding } = useSafeAreaPadding();

  const {
    search,
    setSearch,
    showVirtualModal,
    setShowVirtualModal,
    confirmInviteContact,
    setConfirmInviteContact,
    isCreatingFriend,
    isLoadingFriends,
    listData,
    permissionGranted,
    ensurePermission,
    handleConfirmAddFriend,
    handleVirtualUserCreated,
  } = useSelectionLogic({
    limit: 1,
    showVirtualUserOption: true,
    showGroups: true,
    showFriends: true,
    showContacts: true,
    navigateOnSuccess: false,
    onFriendAdded: (groupData, friendItem) => {
      const currentUserId = useAuthStore.getState().user?.id
        ? String(useAuthStore.getState().user?.id).toLowerCase()
        : '';
      const otherMember = groupData.members?.find((m: any) => {
        const mId = String(m.user_id).toLowerCase();
        return currentUserId ? mId !== currentUserId && mId !== 'me' : true;
      });

      let resolvedFriendId = friendItem?.id || otherMember?.user_id;
      if (!resolvedFriendId || String(resolvedFriendId) === groupData.id || (currentUserId && String(resolvedFriendId).toLowerCase() === currentUserId)) {
        if (otherMember?.user_id) {
          resolvedFriendId = String(otherMember.user_id);
        } else if (confirmInviteContact?.id && !confirmInviteContact.id.startsWith('virtual_')) {
          resolvedFriendId = confirmInviteContact.id;
        } else {
          resolvedFriendId = friendItem?.id || `friend_${Date.now()}`;
        }
      }

      const resolvedName =
        friendItem?.name || otherMember?.name || confirmInviteContact?.name || groupData.name || 'Friend';
      const resolvedPhone =
        friendItem?.phone || otherMember?.phone_number || confirmInviteContact?.phone || '';
      const resolvedAvatar = friendItem?.avatar?.url || otherMember?.avatar?.url || undefined;

      const selectedFriend: SelectedFriendContext = {
        id: String(resolvedFriendId),
        name: resolvedName,
        phone: resolvedPhone,
        avatar: resolvedAvatar,
        friend_group_id: groupData.id,
        group_type: 'FRIEND',
      };

      onSelect(selectedFriend);
    }
  });

  return (
    <View className="flex-1">
      <View className="px-5 pt-2 pb-2">
        <Text size='p2' className="font-bold mb-2">With you and:</Text>
        <SearchBar
          placeholder="Enter name or group..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
        />
      </View>

      <View className="flex-1 px-5">
        <FlatList
          data={listData}
          keyExtractor={(item) => {
            if (item.type === 'header') return `header-${item.title}`;
            const data = item.data as unknown as { id?: string; phone?: string };
            const dataId = data?.id || data?.phone || '';
            return `${item.section || ''}-${item.type}-${String(dataId)}`;
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: normalScrollPadding }}
          ListHeaderComponent={
            <View>
              {!permissionGranted && (
                <PermissionRequiredCard
                  onAllow={() => ensurePermission(true)}
                  primaryColor={themeColors.primary}
                />
              )}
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
            </View>
          }
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return (
                <View className="bg-background py-1.5 pt-3 ml-1">
                  <Text className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    {item.title}
                  </Text>
                </View>
              );
            }
            return (
              <SelectionItemCell
                item={item}
                isSelected={false}
                isMultiSelect={false}
                onPress={(selected, type) => {
                  Keyboard.dismiss();
                  if (type === 'contact') {
                    setConfirmInviteContact(selected as AppContact);
                  } else {
                    onSelect(selected);
                  }
                }}
                colorsList={colors}
              />
            );
          }}
          ListEmptyComponent={
            !isLoadingFriends ? (
              <View className="py-12 items-center">
                <Ionicons name="search-outline" size={32} color={colors.gray[400]} />
                <Text className="text-muted-foreground text-xs mt-2">No matching items found</Text>
              </View>
            ) : null
          }
        />
      </View>

      <AddFriendConfirmModal
        visible={!!confirmInviteContact}
        contact={confirmInviteContact}
        isLoading={isCreatingFriend}
        onClose={() => setConfirmInviteContact(null)}
        onConfirm={handleConfirmAddFriend}
      />

      <CreateVirtualUserModal
        isOpen={showVirtualModal}
        onClose={() => setShowVirtualModal(false)}
        onCreated={(contact) => {
          handleVirtualUserCreated(contact);
          // Auto select it for the transaction by triggering confirmation modal!
          setConfirmInviteContact(contact);
        }}
      />
    </View>
  );
};
