import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from '@/components/forms/FormInput';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { getApiErrorMessage } from '@/core/utils/apiError';
import { deleteAccountSchema } from '../schemas';
import type {
  DeleteAccountFormValues,
  DeleteAccountRequest,
  DeleteAccountResponse,
} from '../types';

const IMPACT_ITEMS: Array<{
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  danger?: boolean;
}> = [
  {
    icon: 'log-out-outline',
    title: 'All sessions signed out',
    subtitle: 'Active logins on every phone and device end immediately.',
    danger: true,
  },
  {
    icon: 'trash-outline',
    title: 'Personal info permanently erased',
    subtitle: 'Your profile, login credentials, and app preferences are wiped.',
    danger: true,
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'DPDP Act, 2023 compliant',
    subtitle: 'Once deleted, your account cannot be recovered or restored.',
  },
];

export const DeleteAccountScreen: React.FC = () => {
  const router = useRouter();
  const { colors } = useTheme();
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
  const isConfirmed = confirmationText?.trim().toUpperCase() === 'DELETE';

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
        const err = error as {
          response?: { data?: { error?: { code?: string }; message?: string } };
        };
        const errorCode = err.response?.data?.error?.code;
        const msg = getApiErrorMessage(error, 'Failed to delete account. Please try again.');

        if (errorCode === 'UNSETTLED_BALANCES_EXIST' || msg.toLowerCase().includes('unsettled')) {
          setUnsettledDebtPrompt(true);
        } else {
          toast.error(msg);
        }
      },
    },
  });

  const onSubmit = (data: DeleteAccountFormValues) => {
    deleteAccountMutate({
      password: data.password?.trim() ? data.password.trim() : undefined,
      confirmation_text: data.confirmation_text.trim().toUpperCase(),
      reason: data.reason?.trim() ? data.reason.trim() : undefined,
      force: false,
    });
  };

  const handleForceDelete = () => {
    const values = watch();
    deleteAccountMutate({
      password: values.password?.trim() ? values.password.trim() : undefined,
      confirmation_text: values.confirmation_text?.trim().toUpperCase() || 'DELETE',
      reason: values.reason?.trim() ? values.reason.trim() : undefined,
      force: true,
    });
  };

  return (
    <ScreenContainer>
      <Header title="Delete Account" showBackButton />

      <ScrollContainer showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        {/* Clean Open-Canvas Hero */}
        <View className="items-center px-2 pb-6 pt-3">
          <View className="mb-3.5 h-16 w-16 items-center justify-center rounded-2xl bg-error-soft">
            <Ionicons name="trash-outline" size={28} color={colors.error} />
          </View>
          <Text size="s1" className="text-center font-extrabold tracking-tight text-foreground">
            Delete your account?
          </Text>
          <Text size="p2" variant="muted" className="mt-1.5 text-center leading-5">
            This action is permanent and cannot be undone under the DPDP Act, 2023.
          </Text>
        </View>

        {/* What Happens — Open-canvas grouped rows matching More & Settings */}
        <View className="mb-5">
          <Text
            variant="muted"
            size="l2"
            className="mb-2.5 ml-1 text-xs font-bold uppercase tracking-wider">
            What Happens Next
          </Text>
          <View className="gap-3">
            {IMPACT_ITEMS.map((item) => (
              <View key={item.title} className="flex-row items-center gap-3.5 py-0.5">
                <View
                  className={
                    item.danger
                      ? 'h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-error-soft'
                      : 'h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/45'
                  }>
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={item.danger ? colors.error : colors.foreground}
                  />
                </View>
                <View className="min-w-0 flex-1">
                  <Text size="p2" className="font-bold text-foreground">
                    {item.title}
                  </Text>
                  <Text size="c1" variant="muted" className="mt-0.5 leading-4">
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Subtle Backup Prompt */}
        <Pressable
          onPress={() => router.push(routes.profile.exportData)}
          className="mb-6 flex-row items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-emerald-soft px-4 py-3.5 active:opacity-80">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card">
              <Ionicons name="cloud-download-outline" size={18} color={colors.primary} />
            </View>
            <View className="min-w-0 flex-1">
              <Text size="p2" className="font-bold text-foreground">
                Save a backup first?
              </Text>
              <Text size="c1" variant="muted" numberOfLines={1}>
                Download a copy of your account data
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
        </Pressable>

        {/* Conditional Unsettled Dues Warning */}
        {unsettledDebtPrompt ? (
          <View className="mb-6 rounded-2xl border border-error/30 bg-error-soft p-4">
            <Text size="p2" className="font-bold text-error">
              Pending dues found
            </Text>
            <Text size="c1" variant="muted" className="mt-1 leading-4">
              Pending balances were detected on this account. Confirm below if you still want to
              permanently remove your personal profile.
            </Text>
            <View className="mt-3 flex-row gap-2.5">
              <Button
                variant="outline"
                label="Cancel"
                onPress={() => {
                  setUnsettledDebtPrompt(false);
                  router.back();
                }}
                className="flex-1 rounded-full"
                disabled={isPending}
              />
              <Button
                variant="danger"
                label="Force Delete"
                onPress={handleForceDelete}
                loading={isPending}
                className="flex-1 rounded-full"
              />
            </View>
          </View>
        ) : null}

        {/* Open-Canvas Verification Form */}
        <View>
          <View className="mb-3 flex-row items-center justify-between px-1">
            <Text variant="muted" size="l2" className="text-xs font-bold uppercase tracking-wider">
              Confirm Deletion
            </Text>
            {isConfirmed ? (
              <View className="flex-row items-center gap-1">
                <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                <Text size="c1" variant="primary" className="font-bold">
                  Matched
                </Text>
              </View>
            ) : null}
          </View>

          <FormInput
            control={control}
            name="confirmation_text"
            label='Type "DELETE" to confirm'
            placeholder="DELETE"
            autoCapitalize="characters"
            leftIcon="shield-outline"
            className="mb-4"
          />

          <FormInput
            control={control}
            name="password"
            label="Account Password (if set)"
            placeholder="Skip if you login with OTP"
            secureTextEntry
            leftIcon="lock-closed-outline"
            autoCapitalize="none"
            className="mb-4"
          />

          <FormInput
            control={control}
            name="reason"
            label="Reason for leaving (optional)"
            placeholder="Share quick feedback..."
            maxLength={200}
            leftIcon="chatbubble-outline"
            className="mb-1"
          />
        </View>
      </ScrollContainer>

      <ScreenFooter>
        <Button
          variant="danger"
          label={unsettledDebtPrompt ? 'Confirm Force Deletion' : 'Delete My Account'}
          onPress={unsettledDebtPrompt ? handleForceDelete : handleSubmit(onSubmit)}
          loading={isPending}
          disabled={!unsettledDebtPrompt && (!isConfirmed || isPending)}
          className="w-full rounded-full"
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
