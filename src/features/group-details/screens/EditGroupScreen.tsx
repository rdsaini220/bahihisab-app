import React, { useEffect, useState } from 'react';
import { routes } from '@/core/navigation/routes';
import { View, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';
import { FormInput } from '@/components/forms/FormInput';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { SettingsListRow, SettingsSectionHeader } from '../components/common/SettingsListRow';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useAppQClient } from '@/core/hooks/useAppQClient';
import { FileCategory, useImageUpload } from '@/core/hooks/useImageUpload';
import { useGroupDetailsQuery, groupDetailsQueryKeys } from '../hooks/useGroupDetails';
import { useAuthStore } from '@/core/store/auth.store';
import { useTheme } from '@/core/hooks/useTheme';
import { queryKeys } from '@/core/constants/queryKeys';
import { getLedgerLabel } from '@/core/constants/ledgerConfig';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { logger } from '@/core/lib/logger';
import { GroupItem, MyGroupItem, GroupType } from '@/features/groups/types';
import { getContactDisplayName } from '@/utils/contactHelper';

const editGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required').max(100, 'Group name is too long'),
  description: z.string().optional(),
});

type EditGroupFormValues = z.infer<typeof editGroupSchema>;

export const EditGroupScreen: React.FC = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { updateCache } = useAppQClient();
  const { id } = useLocalSearchParams();
  const groupId = id as string;

  const { data: groupDetails, isLoading: isLoadingDetails } = useGroupDetailsQuery(groupId);

  const currentUser = useAuthStore((state) => state.user);
  const myId = currentUser?.id;
  const currentUserMember = groupDetails?.members?.find((m) => m.user_id === myId);
  const isAdmin =
    currentUserMember?.role?.toUpperCase() === 'ADMIN' ||
    currentUserMember?.role?.toUpperCase() === 'OWNER';

  const [avatarAttachmentId, setAvatarAttachmentId] = useState<string | undefined>(undefined);
  const [tempAvatarUri, setTempAvatarUri] = useState<string | undefined>(undefined);
  const { colors: themeColors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const { confirm, error } = useAppDialog();

  const isFriend = groupDetails?.group_type === GroupType.FRIEND;
  const friendBalance = groupDetails?.overall_net_balance || 0;
  const isSettled = Math.abs(friendBalance) <= 0.01;
  const youGet = friendBalance > 0.01;
  const friendLedgerLabel = getLedgerLabel(GroupType.FRIEND, isSettled ? 0 : friendBalance);
  const otherMember = groupDetails?.members?.find((m) => m.user_id !== myId);
  const friendPhone =
    groupDetails?.display_subtitle || groupDetails?.friend_phone || otherMember?.phone_number;
  const rawFriendTitle = groupDetails?.display_title || otherMember?.name || 'Friend';
  const friendDisplayName = getContactDisplayName(friendPhone, rawFriendTitle);
  const friendAvatar = otherMember?.avatar?.url || groupDetails?.avatar?.url;

  // Mutation for deleting the group (for shared groups)
  const { mutateAsync: deleteGroupAsync } = useAppMutation<any, void>({
    endpoint: `/groups/${groupId}`,
    method: 'DELETE',
    showErrorToast: true,
    showSuccessToast: true,
    invalidateKeys: [queryKeys.dashboard, queryKeys.groups, queryKeys.myGroups],
    mutationOptions: {
      onSuccess: () => {
        updateCache<MyGroupItem>({
          type: 'delete',
          queryKey: queryKeys.myGroups,
          data: groupId,
        });
        updateCache<GroupItem>({
          type: 'delete',
          queryKey: queryKeys.groups,
          data: groupId,
          isInfinite: true,
        });
        queryClient.removeQueries({ queryKey: groupDetailsQueryKeys.groupDetails(groupId) });
        queryClient.removeQueries({ queryKey: queryKeys.group(groupId) });
        // Redirect to dashboard
        router.replace(routes.tabs.home);
      },
    },
  });

  // Mutation for hiding a friend unilaterally
  const { mutateAsync: hideFriendAsync } = useAppMutation<any, void>({
    endpoint: `/groups/${groupId}/hide`,
    method: 'PUT',
    showErrorToast: true,
    showSuccessToast: true,
    invalidateKeys: [queryKeys.dashboard, queryKeys.friendsList],
    mutationOptions: {
      onSuccess: () => {
        router.replace(routes.tabs.friends);
      },
    },
  });

  // Mutation for deleting a friend unilaterally (balance must be 0)
  const { mutateAsync: deleteFriendAsync } = useAppMutation<any, void>({
    endpoint: `/groups/${groupId}/friend`,
    method: 'DELETE',
    showErrorToast: true,
    showSuccessToast: true,
    invalidateKeys: [queryKeys.dashboard, queryKeys.friendsList],
    mutationOptions: {
      onSuccess: () => {
        router.replace(routes.tabs.friends);
      },
    },
  });

  const handleDeleteGroup = () => {
    if (isFriend) {
      handleDeleteFriend();
      return;
    }
    confirm({
      title: 'Delete Group',
      description:
        'Are you sure you want to delete this group? This action will permanently remove all transactions, reports, and member configurations. This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteGroupAsync();
      },
    });
  };

  const handleDeleteFriend = () => {
    if (Math.abs(friendBalance) > 0.01) {
      error({
        title: 'Cannot Delete Friend',
        description: `You have an unsettled balance of ₹${Math.abs(friendBalance).toFixed(2)} with this friend. You must settle up first or hide this friend instead.`,
        confirmLabel: 'OK',
      });
      return;
    }

    confirm({
      title: 'Delete Friend',
      description:
        'Are you sure you want to delete this friend? This will remove them from your friends list. Their side will remain intact.',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteFriendAsync();
      },
    });
  };

  const handleHideFriend = () => {
    confirm({
      title: 'Hide Friend',
      description:
        'Hide this friend from your active list? You can view or unhide them anytime in Hidden Friends.',
      confirmLabel: 'Hide',
      onConfirm: async () => {
        await hideFriendAsync();
      },
    });
  };

  const { control, handleSubmit, reset } = useForm<EditGroupFormValues>({
    resolver: zodResolver(editGroupSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  // Populate form values when groupDetails loads
  useEffect(() => {
    if (groupDetails) {
      reset({
        name: groupDetails.name || '',
        description: groupDetails.description || '',
      });
      if (groupDetails.avatar?.id) {
        setAvatarAttachmentId(groupDetails.avatar.id);
      }
    }
  }, [groupDetails, reset]);

  // Mutation for updating group metadata
  const { mutate: updateGroup, isPending: isUpdating } = useAppMutation<
    any,
    { name: string; description?: string; avatar_attachment_id?: string }
  >({
    endpoint: `/groups/${groupId}`,
    method: 'PATCH',
    showErrorToast: true,
    showSuccessToast: true,
    invalidateKeys: [
      groupDetailsQueryKeys.groupDetails(groupId),
      queryKeys.groups,
      queryKeys.myGroups,
      queryKeys.dashboard,
    ],
    mutationOptions: {
      onSuccess: (rawResponse) => {
        const updatedData = (rawResponse as any)?.data?.id
          ? (rawResponse as any).data
          : rawResponse;
        if (updatedData) {
          updateCache<MyGroupItem>({
            type: 'update',
            queryKey: queryKeys.myGroups,
            data: {
              id: groupId,
              name: updatedData.name,
              avatar: updatedData.avatar,
              group_type: updatedData.group_type,
            },
          });
          updateCache<GroupItem>({
            type: 'update',
            queryKey: queryKeys.groups,
            data: updatedData,
            isInfinite: true,
          });
        }
        router.back();
      },
    },
  });

  // Image upload hook
  const { mutateAsync: uploadImage, isPending: isUploading } = useImageUpload();

  const handleAvatarPress = async () => {
    if (!groupId) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      setTempAvatarUri(asset.uri);
    } catch (error) {
      logger.info('[EditGroupScreen] Group Icon Pick Failed:', error);
    }
  };

  const onSubmit = async (data: EditGroupFormValues) => {
    let finalAvatarId = avatarAttachmentId;

    if (tempAvatarUri) {
      try {
        const uploadResult = await uploadImage({
          fileUri: tempAvatarUri,
          entity_type: FileCategory.GROUP_ICON,
          related_entity_id: groupId,
          is_public: true,
        });

        if (uploadResult && 'id' in uploadResult) {
          finalAvatarId = uploadResult.id;
        } else if (uploadResult && 'attachment_id' in uploadResult) {
          finalAvatarId = uploadResult.attachment_id;
        }
      } catch (error) {
        logger.info('[EditGroupScreen] Group Icon Upload Failed:', error);
        return;
      }
    }

    updateGroup({
      name: data.name,
      description: data.description || '',
      avatar_attachment_id: finalAvatarId,
    });
  };

  if (isLoadingDetails) {
    return (
      <ScreenContainer>
        <Header title="Edit Group" showBackButton />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" />
        </View>
      </ScreenContainer>
    );
  }

  // Determine avatar source url to show
  const avatarSource = tempAvatarUri || groupDetails?.avatar?.url;

  return (
    <ScreenContainer>
      <Header title={isFriend ? 'Friend Settings' : 'Group Settings'} showBackButton />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={normalScrollStyle}
        keyboardShouldPersistTaps="handled"
        className="bg-card flex-1">
        {isFriend ? (
          <View className="flex-1">
            {/* Friend Profile Header */}
            <View className="bg-card border-border/55 items-center border-b px-4 py-6">
              <View className="border-primary/30 overflow-hidden rounded-full border-2">
                <Avatar source={friendAvatar} name={friendDisplayName} size="2xl" />
              </View>
              <Text size="s2" className="text-foreground mt-3.5 text-center font-bold">
                {friendDisplayName}
              </Text>
              {friendPhone ? (
                <Text size="l1" variant="muted" className="mt-0.5 text-center font-medium">
                  {friendPhone}
                </Text>
              ) : null}
            </View>

            {/* Balance Status Section */}
            <SettingsSectionHeader title="Settlement Status" />
            <View className="bg-card border-border/55 border-b px-4 py-3.5">
              <View className="flex-row items-center">
                <View
                  className={`mr-3.5 h-10 w-10 items-center justify-center rounded-sm ${
                    isSettled ? 'bg-primary-soft' : youGet ? 'bg-income-soft' : 'bg-expense-soft'
                  }`}>
                  <Ionicons
                    name={isSettled ? 'checkmark-circle-outline' : 'wallet-outline'}
                    size={19}
                    color={
                      isSettled
                        ? themeColors.primary
                        : youGet
                          ? themeColors.finance.income
                          : themeColors.finance.expense
                    }
                  />
                </View>
                <View className="min-w-0 flex-1 pr-2">
                  <Text size="b1" className="text-foreground font-semibold">
                    {isSettled ? 'All Settled Up' : friendLedgerLabel.text}
                  </Text>
                  {!isSettled && (
                    <Text size="l2" variant="muted" className="mt-0.5">
                      Deleting requires a ₹0.00 net balance
                    </Text>
                  )}
                </View>
                <Text
                  size="b1"
                  className={`shrink-0 font-bold ${
                    isSettled ? 'text-primary' : youGet ? 'text-income' : 'text-expense'
                  }`}>
                  ₹{Math.abs(friendBalance).toFixed(2)}
                </Text>
              </View>
            </View>

            {/* Friend Privacy & Lifecycle Actions */}
            <SettingsSectionHeader title="Actions & Privacy" />
            <SettingsListRow
              label="Hide Friend"
              subLabel="Move to Hidden Friends list"
              icon="eye-off-outline"
              tone="neutral"
              onPress={handleHideFriend}
            />
            <SettingsListRow
              label="Delete Friend"
              subLabel={isSettled ? 'Remove from your friends list' : 'Settle balance first'}
              icon="trash-outline"
              destructive
              showDivider={false}
              onPress={handleDeleteFriend}
            />
          </View>
        ) : (
          <View className="flex-1">
            {/* Avatar Area */}
            <View className="bg-card border-border/55 items-center border-b px-4 py-6">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleAvatarPress}
                disabled={isUploading || isUpdating || !isAdmin}
                className="relative">
                <View className="border-primary overflow-hidden rounded-full border-2">
                  <Avatar source={avatarSource} name={groupDetails?.name || 'Group'} size="2xl" />
                </View>
                {!isAdmin ? null : isUploading ? (
                  <View
                    style={{ backgroundColor: themeColors.scrim }}
                    className="absolute inset-0 items-center justify-center rounded-full">
                    <ActivityIndicator size="small" color={themeColors.primaryForeground} />
                  </View>
                ) : (
                  <View className="bg-primary border-card absolute right-0 bottom-0 h-8 w-8 items-center justify-center rounded-full border-2">
                    <Ionicons name="camera" size={16} color={themeColors.primaryForeground} />
                  </View>
                )}
              </TouchableOpacity>
              <Text size="l1" variant="muted" className="mt-3 text-center">
                {isAdmin
                  ? 'Tap to change group picture'
                  : 'Only group admins can modify group details.'}
              </Text>
            </View>

            {/* Group Details Form Section */}
            <SettingsSectionHeader title="Group Details" />
            <View className="bg-card px-4 py-4">
              <FormInput
                control={control}
                name="name"
                label="Group Name"
                placeholder="Enter group name"
                autoCapitalize="words"
                editable={isAdmin}
              />

              <FormInput
                control={control}
                name="description"
                label="Description"
                placeholder="Enter group description (optional)"
                multiline
                numberOfLines={3}
                className="h-24"
                inputClassName="py-2"
                editable={isAdmin}
              />

              {isAdmin && (
                <View className="mt-4">
                  <Button
                    label="Save Changes"
                    onPress={handleSubmit(onSubmit)}
                    loading={isUpdating || isUploading}
                    disabled={isUpdating || isUploading}
                    className="w-full"
                  />
                </View>
              )}
            </View>

            {/* Danger Zone */}
            {isAdmin && (
              <>
                <SettingsSectionHeader title="Danger Zone" />
                <SettingsListRow
                  label="Delete Group"
                  subLabel="Permanently remove group & history"
                  icon="trash-outline"
                  destructive
                  showDivider={false}
                  onPress={handleDeleteGroup}
                />
              </>
            )}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
};
