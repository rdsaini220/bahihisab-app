import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Header } from '@/components/ui/organisms/Header';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { FormInput } from '@/components/forms/FormInput';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useAuthStore } from '@/core/store/auth.store';
import { useTheme } from '@/core/hooks/useTheme';
import { toast } from '@/components/primitives/toast';
import { SimpleCard } from '../components/SimpleCard';
import { deleteAccountSchema } from '../schemas';
import { DeleteAccountFormValues, DeleteAccountResponse, DeleteAccountRequest } from '../types';

export const DeleteAccountScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const foreground = isDark ? colors.white : colors.dark[1];
  const logout = useAuthStore((state) => state.logout);

  const [unsettledDebtPrompt, setUnsettledDebtPrompt] = useState(false);

  const { control, handleSubmit, watch } = useForm<DeleteAccountFormValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      password: '',
      confirmation_text: '',
      reason: '',
    },
    mode: 'onChange',
  });

  const confirmationText = watch('confirmation_text');
  const isConfirmed = confirmationText?.trim() === 'DELETE';

  const { mutate: deleteAccountMutate, isPending } = useAppMutation<
    DeleteAccountResponse,
    DeleteAccountRequest
  >({
    endpoint: '/users/me',
    method: 'DELETE',
    showErrorToast: false,
    mutationOptions: {
      onSuccess: () => {
        toast.success('Your account and personal data have been deleted successfully.');
        logout();
      },
      onError: (error: unknown) => {
        const err = error as Error & {
          response?: { data?: { error?: { code?: string }; message?: string } };
        };
        const errorCode = err.response?.data?.error?.code;
        const msg = err.response?.data?.message || err.message;

        if (errorCode === 'UNSETTLED_BALANCES_EXIST' || msg?.toLowerCase().includes('unsettled')) {
          setUnsettledDebtPrompt(true);
        } else {
          toast.error(msg || 'Failed to delete account. Please try again.');
        }
      },
    },
  });

  const onSubmit = (data: DeleteAccountFormValues) => {
    deleteAccountMutate({
      password: data.password?.trim() ? data.password.trim() : undefined,
      confirmation_text: data.confirmation_text.trim(),
      reason: data.reason?.trim() ? data.reason.trim() : undefined,
      force: false,
    });
  };

  const handleForceDelete = () => {
    const values = watch();
    deleteAccountMutate({
      password: values.password?.trim() ? values.password.trim() : undefined,
      confirmation_text: values.confirmation_text?.trim() || 'DELETE',
      reason: values.reason?.trim() ? values.reason.trim() : undefined,
      force: true,
    });
  };

  return (
    <ScreenContainer>
      <Header title="Delete Account" showBackButton />

      <ScrollContainer className="py-4">
        {/* Warning Banner */}
        <SimpleCard variant="error">
          <View className="mb-2 flex-row items-center">
            <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-error/10 border border-error/20">
              <Ionicons name="warning-outline" size={22} color={colors.error} />
            </View>
            <View className="flex-1">
              <Text size="p1" className="text-error font-bold">
                Irreversible Account Removal
              </Text>
              <Text size="p2" variant="muted" className="mt-0.5 text-xs">
                DPDP Act, 2023 Statutory Notice
              </Text>
            </View>
          </View>
          <Text size="p2" variant="muted" className="mt-1 leading-relaxed">
            In accordance with the Digital Personal Data Protection (DPDP) Act, 2023, deleting your
            account will permanently erase your personal data. This cannot be undone.
          </Text>
        </SimpleCard>

        {/* What Happens Next Card */}
        <SimpleCard title="What Happens Next">
          <View className="flex-row items-center py-2.5">
            <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-error/10 border border-error/20">
              <Ionicons name="log-out-outline" size={22} color={colors.error} />
            </View>
            <View className="flex-1">
              <Text size="p2" className="text-foreground font-bold">
                Sessions Terminated
              </Text>
              <Text size="p2" variant="muted" className="mt-0.5 text-xs leading-relaxed">
                Active logins across all devices will be immediately signed out.
              </Text>
            </View>
          </View>

          <View className="flex-row items-center py-2.5">
            <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-error/10 border border-error/20">
              <Ionicons name="trash-outline" size={22} color={colors.error} />
            </View>
            <View className="flex-1">
              <Text size="p2" className="text-foreground font-bold">
                Data Permanently Erased
              </Text>
              <Text size="p2" variant="muted" className="mt-0.5 text-xs leading-relaxed">
                Profile credentials, preferences, and personal identifiers are wiped.
              </Text>
            </View>
          </View>

          <View className="flex-row items-center py-2.5">
            <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
              <Ionicons name="people-outline" size={22} color={foreground} />
            </View>
            <View className="flex-1">
              <Text size="p2" className="text-foreground font-bold">
                Shared Balances Preserved
              </Text>
              <Text size="p2" variant="muted" className="mt-0.5 text-xs leading-relaxed">
                Group split records remain so your friends&apos; balances stay accurate.
              </Text>
            </View>
          </View>
        </SimpleCard>

        {/* Unsettled Balances Warning (Conditional) */}
        {unsettledDebtPrompt && (
          <SimpleCard variant="error" title="Unsettled Dues Detected">
            <Text size="p2" variant="muted" className="mb-3 leading-relaxed">
              You have unsettled balances with friends or groups. You can confirm forced deletion to
              anonymize your account while keeping group split records intact.
            </Text>

            <View className="flex-row gap-x-2">
              <Button
                variant="outline"
                label="Cancel"
                onPress={() => {
                  setUnsettledDebtPrompt(false);
                  router.back();
                }}
                className="mr-2 flex-1 rounded-sm"
                disabled={isPending}
              />
              <Button
                variant="danger"
                label="Force Delete"
                onPress={handleForceDelete}
                loading={isPending}
                className="flex-1 rounded-sm"
              />
            </View>
          </SimpleCard>
        )}

        {/* Verification Form Card */}
        <SimpleCard
          title="Verification Required"
          headerRight={
            isConfirmed ? (
              <View className="flex-row items-center">
                <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                <Text size="l2" variant="primary" className="ml-1 font-bold">
                  Matched
                </Text>
              </View>
            ) : null
          }>
          <FormInput
            control={control}
            name="password"
            label="Account Password"
            placeholder="Enter your password"
            secureTextEntry
            leftIcon="lock-closed-outline"
            autoCapitalize="none"
          />

          <FormInput
            control={control}
            name="confirmation_text"
            label='Confirm by typing "DELETE"'
            placeholder='Type "DELETE"'
            autoCapitalize="characters"
            leftIcon="trash-outline"
          />

          <FormInput
            control={control}
            name="reason"
            label="Reason (Optional)"
            placeholder="Tell us why you are leaving"
            maxLength={200}
            className="mb-1"
          />
        </SimpleCard>
      </ScrollContainer>

      {/* Fixed Bottom Action Bar */}
      <ScreenFooter>
        {unsettledDebtPrompt ? (
          <Button
            variant="danger"
            label="Confirm Force Deletion"
            onPress={handleForceDelete}
            loading={isPending}
            className="w-full rounded-sm"
          />
        ) : (
          <Button
            variant="danger"
            label="Delete My Account"
            onPress={handleSubmit(onSubmit)}
            loading={isPending}
            disabled={!isConfirmed || isPending}
            className="w-full rounded-sm"
          />
        )}
      </ScreenFooter>
    </ScreenContainer>
  );
};
