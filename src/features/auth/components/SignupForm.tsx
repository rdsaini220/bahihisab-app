import React, { useCallback } from 'react';
import { routes } from '@/core/navigation/routes';
import { View, TouchableOpacity, Pressable, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { FormInput } from '@/components/forms/FormInput';
import { FormPhoneInput } from '@/components/forms/FormPhoneInput';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { getDeviceInfo } from '../utils/getDeviceInfo';
import { logger } from '@/core/lib/logger';
import { RegisterResponse } from '../types';
import { AuthDivider } from './AuthDivider';
import { signupSchema, SignupFormValues } from '../schemas';
import { LEGAL_CONSTANTS, openLegalLink } from '@/features/profile/constants';
import { cn } from '@/utils/cn';

export const SignupForm: React.FC = () => {
  const router = useRouter();
  const draft = useLocalSearchParams<{
    name?: string;
    email?: string;
    phone?: string;
    countryIso?: string;
    agreedToTerms?: string;
  }>();
  const { colors } = useTheme();

  const methods = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: 'onTouched',
    defaultValues: {
      name: draft.name || '',
      email: draft.email || '',
      password: '',
      phone: draft.phone || '',
      country_iso: draft.countryIso || 'IN',
      terms_accepted: draft.agreedToTerms === 'true',
    },
  });

  const { mutate: signupMutate, isPending } = useAppMutation<
    RegisterResponse,
    SignupFormValues & { device_info?: Awaited<ReturnType<typeof getDeviceInfo>> }
  >({
    endpoint: '/auth/register',
    method: 'POST',
    showErrorToast: true,
    mutationOptions: {
      onSuccess: (response, variables) => {
        const fallbackToEmail = response?.fallback_to === 'email';
        const targetIdentifier = fallbackToEmail ? response?.identifier : variables.phone;

        router.replace({
          pathname: '/(auth)/login-with-otp',
          params: {
            identifier: targetIdentifier,
            skipRequest: 'true',
            from: 'register',
            name: variables.name,
            email: variables.email,
            phone: variables.phone,
            countryIso: variables.country_iso || 'IN',
            agreedToTerms: 'true',
            ...(fallbackToEmail ? { fallbackTo: 'email' } : {}),
          },
        });
      },
    },
  });

  const onSubmit = useCallback(
    methods.handleSubmit(async (data: SignupFormValues) => {
      let deviceInfo;
      try {
        deviceInfo = await getDeviceInfo();
      } catch (e) {
        logger.info('Failed to fetch device info', e);
      }
      signupMutate({
        ...data,
        terms_accepted: true,
        policy_version: '1.0',
        ...(deviceInfo ? { device_info: deviceInfo } : {}),
      });
    }),
    [methods, signupMutate]
  );

  return (
    <View className="flex-1">
      <FormProvider {...methods}>
        <View className="space-y-4">
          <FormInput
            name="name"
            label="Full Name"
            placeholder="Enter your name"
            leftIcon="person-outline"
          />

          <FormInput
            name="email"
            label="Email Address"
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon="mail-outline"
          />

          <FormInput
            name="password"
            label="Password"
            placeholder="Enter password"
            secureTextEntry={true}
            leftIcon="lock-closed-outline"
          />

          <FormPhoneInput
            name="phone"
            label="Phone Number"
            placeholder="00000 00000"
            defaultCode="IN"
          />

          {/* DPDP Statutory Consent & Age Confirmation Checkbox */}
          <Controller
            control={methods.control}
            name="terms_accepted"
            render={({ field: { value, onChange }, fieldState: { error } }) => {
              const handleToggle = () => {
                const nextVal = !value;
                onChange(nextVal);
                if (nextVal) {
                  methods.clearErrors('terms_accepted');
                }
                methods.trigger('terms_accepted');
              };

              return (
                <View className="mb-2">
                  <Pressable
                    onPress={handleToggle}
                    hitSlop={8}
                    className={cn(
                      'flex-row items-start rounded-md border p-3.5',
                      value
                        ? 'border-primary/30 bg-primary/5'
                        : error
                          ? 'border-error bg-error/5'
                          : 'border-border/60 bg-muted/20'
                    )}>
                    <View
                      className={cn(
                        'mt-0.5 mr-3 h-5 w-5 items-center justify-center rounded-sm border',
                        value
                          ? 'border-primary bg-primary'
                          : error
                            ? 'border-error bg-card'
                            : 'border-border bg-card'
                      )}>
                      {value ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                    </View>
                    <View className="flex-1">
                      <Text
                        variant="default"
                        size="l1"
                        className="text-muted-foreground leading-relaxed">
                        I confirm that I am{' '}
                        <Text variant="default" size="l1" className="text-foreground font-bold">
                          18 years of age or older
                        </Text>{' '}
                        and agree to BahiHisab&apos;s{' '}
                        <Text
                          variant="primary"
                          size="l1"
                          className="font-bold underline"
                          onPress={() => void openLegalLink(LEGAL_CONSTANTS.TERMS_URL, 'Terms & Conditions')}>
                          Terms and Conditions
                        </Text>{' '}
                        and{' '}
                        <Text
                          variant="primary"
                          size="l1"
                          className="font-bold underline"
                          onPress={() => void openLegalLink(LEGAL_CONSTANTS.PRIVACY_POLICY_URL, 'Privacy Policy')}>
                          Privacy Policy
                        </Text>
                        .
                      </Text>
                    </View>
                  </Pressable>

                  {error && (
                    <Text variant="error" size="l1" className="mt-1.5 ml-2 font-medium">
                      {error.message}
                    </Text>
                  )}
                </View>
              );
            }}
          />
        </View>
      </FormProvider>

      {/* Action Button & Footer Options */}
      <View className="mt-8">
        <Button
          variant="primary"
          label="Register"
          onPress={onSubmit}
          loading={isPending || methods.formState.isSubmitting}
          className="mb-6 w-full"
        />

        <View className="mt-2 mb-6">
          <AuthDivider />
        </View>

        {/* Login Navigation Link */}
        <View className="flex-row justify-center">
          <Text variant="muted" size="p2">
            Already have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.push(routes.auth.login)}>
            <Text variant="primary" size="p2" className="font-semibold">
              Login
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};
