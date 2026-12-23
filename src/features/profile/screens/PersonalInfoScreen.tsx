import React, { useEffect } from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { Header } from '@/components/ui/organisms/Header';
import { FormInput } from '@/components/forms/FormInput';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { useAuthStore } from '@/core/store/auth.store';
import { routes } from '@/core/navigation/routes';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { FileCategory, useImageUpload } from '@/core/hooks/useImageUpload';
import { httpClient as apiClient } from '@/core/lib/axios';
import { User } from '@/features/auth/types';
import { useTheme } from '@/core/hooks/useTheme';
import { personalInfoSchema } from '../schemas';
import { PersonalInfoFormValues } from '../types';
import { logger } from '@/core/lib/logger';

export const PersonalInfoScreen: React.FC = () => {
  const router = useRouter();
  useTheme();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const { control, handleSubmit, reset } = useForm<PersonalInfoFormValues>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      name: user?.name || '',
    },
  });

  // Sync state if user loads later
  useEffect(() => {
    if (user) {
      reset({ name: user.name });
    }
  }, [user, reset]);

  // Mutation for updating profile name
  const { mutate: updateProfile, isPending: isUpdating } = useAppMutation<
    User,
    PersonalInfoFormValues
  >({
    endpoint: '/users/me/profile',
    method: 'PATCH',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: (updatedUser) => {
        setUser(updatedUser);
      },
    },
  });

  // Avatar upload hook
  const { mutateAsync: uploadImage, isPending: isUploading } = useImageUpload();

  const handleAvatarPress = async () => {
    if (!user?.id) return;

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

      await uploadImage({
        fileUri: asset.uri,
        entity_type: FileCategory.PROFILE_PIC,
        related_entity_id: user.id,
        is_public: true,
        mimeType: asset.mimeType || undefined,
        fileName: asset.fileName || undefined,
      });

      // Refresh profile data to get updated avatar
      const res = await apiClient.get<{ success: boolean; data: { user: User } }>('/auth/profile');
      if (res.data.success) {
        setUser(res.data.data.user);
      }
    } catch (error) {
      logger.info('[PersonalInfoScreen] Avatar Update Failed:', error);
    }
  };

  const onSubmit = (data: PersonalInfoFormValues) => {
    updateProfile(data);
  };

  return (
    <ScreenContainer>
      <Header title="Personal Info" showBackButton />
      <ScrollContainer className="py-4">
        {/* Avatar Area */}
        <View className="items-center py-6 mb-2">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleAvatarPress}
            disabled={isUploading}
            className="relative"
          >
            <View className="rounded-full bg-muted/80 border border-primary/50">
              <Avatar source={user?.avatar?.url} name={user?.name || 'User'} size="2xl" />
            </View>
            {isUploading ? (
              <View className="absolute inset-0 bg-black/40 rounded-full justify-center items-center">
                <ActivityIndicator size="small" color="white" />
              </View>
            ) : (
              <View className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-primary justify-center items-center border-[3px] border-card shadow-sm">
                <Ionicons name="camera" size={14} color="white" />
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Editable Name Field */}
        <FormInput
          control={control}
          name="name"
          label="Full Name"
          placeholder="Enter your name"
          autoCapitalize="words"
        />

        {/* Account Details & Info */}
        <View className="mt-4 mb-6">
          <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 ml-1">
            Contact Information
          </Text>

          {/* Email Info */}
          <View className="bg-muted rounded-sm p-4 flex-row justify-between items-center mb-3">
            <View className="flex-1 mr-4">
              <Text className="text-xs text-muted-foreground mb-1">Email Address</Text>
              <Text className="text-sm text-foreground font-bold" numberOfLines={1}>
                {user?.email || 'Not configured'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push(routes.profile.changeContact)}
              className="bg-primary/10 border border-primary/50 px-4 py-2 rounded-full active:bg-muted/50"
            >
              <Text className="text-[10px] text-foreground font-extrabold uppercase">Change</Text>
            </TouchableOpacity>
          </View>

          {/* Phone Info */}
          <View className="bg-muted rounded-sm p-4 flex-row justify-between items-center mb-6">
            <View className="flex-1 mr-4">
              <Text className="text-xs text-muted-foreground mb-1">Phone Number</Text>
              <Text className="text-sm text-foreground font-bold" numberOfLines={1}>
                {user?.phone || 'Not configured'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push(routes.profile.changeContact)}
              className="bg-primary/10 border border-primary/50 px-4 py-2 rounded-full active:bg-muted/50"
            >
              <Text className="text-[10px] text-foreground font-extrabold uppercase">Change</Text>
            </TouchableOpacity>
          </View>

          <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 ml-1">
            Account Status
          </Text>

          <View className="flex-row justify-start mb-6">
            <View className="bg-muted rounded-2xl flex-1 flex-row items-center justify-center py-4 mx-1.5 border border-border/20">
              <View className="w-1.5 h-1.5 rounded-full bg-success mr-2" />
              <Text size="l2" className="text-foreground font-bold uppercase tracking-wider text-[10px]">
                {user?.plan || 'FREE'} PLAN
              </Text>
            </View>
            <View className="bg-muted rounded-2xl flex-1 items-center justify-center py-4 mx-1.5 border border-border/20">
              <Text size="l2" className="text-primary font-bold uppercase tracking-wider text-[10px]">
                {user?.status || 'ACTIVE'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollContainer>

      {/* Fixed Bottom Action Area */}
      <ScreenFooter className="pt-4">
        <Button
          label="Save Changes"
          onPress={handleSubmit(onSubmit)}
          loading={isUpdating}
          disabled={isUpdating}
          className="w-full"
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
