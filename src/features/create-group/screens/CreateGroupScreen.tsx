import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Keyboard, Platform, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';

import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { KeyboardContainer } from '@/components/ui/templates/KeyboardContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { queryKeys } from '@/core/constants/queryKeys';
import { useAppQClient } from '@/core/hooks/useAppQClient';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { useSelectionStore } from '@/core/store/selection.store';
import { SettingsSectionHeader } from '@/features/group-details/components/common/SettingsListRow';
import { GroupItem, MyGroupItem } from '@/features/groups/types';
import { cn } from '@/utils/cn';
import { CurrencySelectBottomSheet } from '../components/CurrencySelectBottomSheet';
import { CURRENCY_TYPES } from '../constants';
import { createGroupSchema, CreateGroupFormValues } from '../schemas';

interface WrappedGroupPayload {
  data?: WrappedGroupPayload | GroupItem;
  id?: string;
  group_type?: GroupItem['group_type'];
}

function unwrapCreatedGroup(raw: unknown): GroupItem {
  let current = raw as WrappedGroupPayload | GroupItem;
  while (
    current &&
    typeof current === 'object' &&
    'data' in current &&
    current.data &&
    typeof current.data === 'object' &&
    ('id' in current.data || 'group_type' in current.data)
  ) {
    current = current.data;
  }
  return current as GroupItem;
}

export const CreateGroupScreen: React.FC = () => {
  const router = useRouter();
  const { returnToTransaction } = useLocalSearchParams<{ returnToTransaction?: string }>();
  const { colors: themeColors, isDark } = useTheme();
  const currencyBottomSheetRef = useRef<BottomSheetModal>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const isDescriptionFocused = useRef(false);

  const mutedIconColor = isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground;
  const placeholderColor = isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground;
  const sectionBorderClass = 'border-border/55';

  // Smooth concurrent scroll when description input gains keyboard focus
  useEffect(() => {
    const showListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        if (isDescriptionFocused.current) {
          setTimeout(() => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }, 50);
        }
      }
    );
    return () => {
      showListener.remove();
    };
  }, []);

  const { tempSelectedContacts, setTempSelectedContacts, clearTempSelectedContacts } =
    useSelectionStore();
  const { updateCache, queryClient } = useAppQClient();
  const currentUser = useAuthStore((state) => state.user);

  // Initialize selection store and clean up on unmount
  useEffect(() => {
    clearTempSelectedContacts();
    return () => {
      clearTempSelectedContacts();
    };
  }, [clearTempSelectedContacts]);

  const { mutate: createGroup, isPending } = useAppMutation<GroupItem, CreateGroupFormValues>({
    endpoint: '/groups',
    method: 'POST',
    showSuccessToast: true,
    showErrorToast: true,
    mutationOptions: {
      onSuccess: (rawResponse) => {
        const groupData = unwrapCreatedGroup(rawResponse);

        const newMyGroup: MyGroupItem = {
          id: groupData.id,
          name: groupData.name,
          avatar: groupData.avatar || null,
          group_type: groupData.group_type,
          total_members: groupData.members?.length || tempSelectedContacts.length + 1 || 1,
        };

        queryClient.setQueryData<MyGroupItem[]>(queryKeys.myGroups, (old) => {
          if (!old || !Array.isArray(old)) return [newMyGroup];
          if (old.some((g) => g.id === groupData.id)) return old;
          return [newMyGroup, ...old];
        });

        updateCache<GroupItem>({
          type: 'add',
          queryKey: queryKeys.groups,
          data: groupData,
          isInfinite: true,
        });

        queryClient.setQueryData(queryKeys.group(groupData.id), groupData);

        queryClient.invalidateQueries({ queryKey: queryKeys.myGroups, refetchType: 'all' });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups, refetchType: 'all' });
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard, refetchType: 'all' });

        setTimeout(() => {
          if (returnToTransaction === 'true') {
            router.replace(
              routes.transaction.add({ groupId: groupData.id, groupType: groupData.group_type })
            );
          } else {
            router.replace(routes.group.detail(groupData.id));
          }
        }, 150);
      },
    },
  });

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateGroupFormValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: '',
      description: '',
      group_type: 'SHARED',
      currency: currentUser?.currency || 'INR',
      members: [],
    },
  });

  const watchedCurrency = watch('currency');

  const selectedCurrencyDetail = useMemo(() => {
    return CURRENCY_TYPES.find((c) => c.value === watchedCurrency) || CURRENCY_TYPES[0];
  }, [watchedCurrency]);

  const handleOpenMembersPicker = useCallback(() => {
    router.push(routes.modal.memberSelect({ mode: 'groupMembers', limit: 20 }));
  }, [router]);

  const handleRemoveContact = useCallback(
    (phone: string) => {
      setTempSelectedContacts(tempSelectedContacts.filter((c) => c.phone !== phone));
    },
    [tempSelectedContacts, setTempSelectedContacts]
  );

  const onSubmit = (data: CreateGroupFormValues) => {
    const members = tempSelectedContacts.map((c) => ({
      name: c.name,
      phone: c.phone,
    }));
    createGroup({ ...data, group_type: 'SHARED', members });
  };

  const membersTitle =
    tempSelectedContacts.length > 0 ? `Members (${tempSelectedContacts.length})` : 'Members';

  return (
    <ScreenContainer>
      <Header title="Create Group" showBackButton className={cn('border-b', sectionBorderClass)} />

      <KeyboardContainer behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollContainer
          ref={scrollViewRef}
          horizontalPadding={0}
          hasTabNavigation={false}
          adjustPaddingForKeyboard
          keyboardPaddingExtra={180}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
          className="bg-card flex-1">
          {/* WhatsApp-style compact top identity row */}
          <View className="bg-card px-4 pt-4 pb-4">
            <View className="flex-row items-center">
              <View className="bg-primary-soft mr-3.5 h-12 w-12 shrink-0 items-center justify-center rounded-full">
                <Ionicons name="people-outline" size={24} color={themeColors.primary} />
              </View>

              <View className="min-w-0 flex-1">
                <Controller
                  control={control}
                  name="name"
                  render={({ field: { onChange, value } }) => (
                    <Input
                      value={value || ''}
                      onChangeText={onChange}
                      placeholder="Group name"
                      placeholderTextColor={placeholderColor}
                      className={cn(
                        'min-h-11 rounded-none border-0 border-b bg-transparent px-0',
                        errors.name?.message ? 'border-error' : 'border-primary/70'
                      )}
                      inputClassName="text-lg font-semibold py-1"
                      error={Boolean(errors.name?.message)}
                      autoFocus
                    />
                  )}
                />
              </View>
            </View>

            {errors.name?.message ? (
              <Text size="l1" variant="error" className="mt-2 ml-[62px] font-medium">
                {errors.name.message}
              </Text>
            ) : (
              <Text size="l2" variant="muted" className="mt-2 ml-[62px]">
                Give your group a short, clear name
              </Text>
            )}
          </View>

          {/* Members section */}
          <SettingsSectionHeader title={membersTitle} />
          {tempSelectedContacts.length === 0 ? (
            <AppPressable
              onPress={handleOpenMembersPicker}
              scaleFeedback={false}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel="Add members"
              className="bg-card flex-row items-center px-4 py-3.5">
              <View className="bg-primary-soft mr-3.5 h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <Ionicons name="person-add-outline" size={19} color={themeColors.primary} />
              </View>
              <View className="min-w-0 flex-1">
                <Text size="b1" className="text-foreground font-semibold">
                  Add members
                </Text>
                <Text size="l1" variant="muted" className="mt-0.5">
                  Split expenses with friends (optional)
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={mutedIconColor} />
            </AppPressable>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14 }}
              className="bg-card">
              {/* + Add button */}
              <AppPressable
                onPress={handleOpenMembersPicker}
                scaleFeedback={false}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel="Edit selected members"
                className="mr-3 w-14 items-center">
                <View className="bg-primary-soft h-12 w-12 items-center justify-center rounded-full">
                  <Ionicons name="add" size={24} color={themeColors.primary} />
                </View>
                <Text size="l2" variant="primary" numberOfLines={1} className="mt-1 font-semibold">
                  Add
                </Text>
              </AppPressable>

              {/* Selected member chips with individual remove */}
              {tempSelectedContacts.map((contact) => (
                <View key={contact.phone} className="mr-3 w-14 items-center">
                  <View className="relative">
                    <Avatar source={contact.avatar} name={contact.name} size="lg" />
                    <AppPressable
                      onPress={() => handleRemoveContact(contact.phone)}
                      scaleFeedback={false}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${contact.name}`}
                      className="bg-background border-border absolute -top-0.5 -right-0.5 h-5 w-5 items-center justify-center rounded-full border">
                      <Ionicons name="close" size={11} color={mutedIconColor} />
                    </AppPressable>
                  </View>
                  <Text size="l2" variant="muted" numberOfLines={1} className="mt-1 text-center">
                    {contact.name.split(' ')[0]}
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}

          {/* Description section */}
          <SettingsSectionHeader title="Description" />
          <View className="bg-card px-4 py-2">
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value } }) => (
                <Input
                  value={value || ''}
                  onChangeText={onChange}
                  placeholder="What is this group for? (e.g. My income, expenses & investments)"
                  placeholderTextColor={placeholderColor}
                  multiline
                  numberOfLines={3}
                  className="h-20 border-0 bg-transparent px-0"
                  inputClassName="text-sm leading-5"
                  onFocus={() => {
                    isDescriptionFocused.current = true;
                  }}
                  onBlur={() => {
                    isDescriptionFocused.current = false;
                  }}
                />
              )}
            />
          </View>

          {/* Settings section */}
          <SettingsSectionHeader title="Settings" />
          <View
            className={cn(
              'bg-card flex-row items-center border-b px-4 py-3.5',
              sectionBorderClass
            )}>
            <View className="bg-primary-soft mr-3.5 h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <Text size="p1" variant="primary" className="font-bold">
                {selectedCurrencyDetail.symbol}
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text size="b1" className="text-foreground font-semibold">
                Base currency
              </Text>
              <Text size="l1" variant="muted" className="mt-0.5">
                {selectedCurrencyDetail.label} ({selectedCurrencyDetail.value})
              </Text>
            </View>
            <View className="bg-muted border-border/50 rounded-full border px-2.5 py-0.5">
              <Text size="l2" className="text-foreground/80 font-semibold">
                Default
              </Text>
            </View>
          </View>
        </ScrollContainer>

        <ScreenFooter variant="card" className={cn('border-t', sectionBorderClass)}>
          <Button label="Create Group" onPress={handleSubmit(onSubmit)} loading={isPending} />
        </ScreenFooter>
      </KeyboardContainer>

      <CurrencySelectBottomSheet
        sheetRef={currencyBottomSheetRef}
        selectedCurrency={watchedCurrency}
        onSelectCurrency={(value) => setValue('currency', value)}
      />
    </ScreenContainer>
  );
};
