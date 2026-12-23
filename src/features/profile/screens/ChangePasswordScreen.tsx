import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { Header } from '@/components/ui/organisms/Header';
import { FormInput } from '@/components/forms/FormInput';
import { Button } from '@/components/ui/atoms/Button';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { changePasswordSchema } from '../schemas';
import { ChangePasswordFormValues } from '../types';

export const ChangePasswordScreen: React.FC = () => {
  const router = useRouter();

  const { mutate: changePassword, isPending } = useAppMutation<
    unknown,
    { old_password: string; new_password: string }
  >({
    endpoint: '/auth/change-password',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: () => {
        router.back();
      },
    },
  });

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      old_password: '',
      new_password: '',
      confirm_password: '',
    },
  });

  const onSubmit = (data: ChangePasswordFormValues) => {
    changePassword({
      old_password: data.old_password,
      new_password: data.new_password,
    });
  };

  return (
    <ScreenContainer>
      <Header title="Change Password" showBackButton />
      <ScrollContainer className="py-4">
        <View className="space-y-4">
          <FormInput
            control={control}
            name="old_password"
            label="Old Password"
            placeholder="••••••••"
            secureTextEntry
          />

          <FormInput
            control={control}
            name="new_password"
            label="New Password"
            placeholder="••••••••"
            secureTextEntry
          />

          <FormInput
            control={control}
            name="confirm_password"
            label="Confirm New Password"
            placeholder="••••••••"
            secureTextEntry
          />

          <View className="mt-6">
            <Button
              label="Change Password"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting || isPending}
            />
          </View>
        </View>
      </ScrollContainer>
    </ScreenContainer>
  );
};
