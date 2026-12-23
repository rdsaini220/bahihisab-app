import React, { useState, useCallback, useEffect } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { Header } from '@/components/ui/organisms/Header';
import { FormInput } from '@/components/forms/FormInput';
import { FormPhoneInput } from '@/components/forms/FormPhoneInput';
import { FormOtpInput } from '@/components/forms/FormOtpInput';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { SelectionCard } from '@/components/ui/molecules/SelectionCard';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { httpClient as apiClient } from '@/core/lib/axios';
import { useAuthStore } from '@/core/store/auth.store';
import { User } from '@/features/auth/types';
import { colors } from '@/core/theme/colors';
import { useTheme } from '@/core/hooks/useTheme';

import { emailSchema, phoneSchema, otpSchema } from '../schemas';
import { Step, ContactType, EmailForm, PhoneForm, OtpForm } from '../types';
import { logger } from '@/core/lib/logger';

// Countdown Resend button
const ResendButton = ({ onResend, isLoading }: { onResend: () => void; isLoading: boolean }) => {
  const [timer, setTimer] = useState(60);
  const { colors: themeColors } = useTheme();

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const handleResend = () => {
    if (timer > 0 || isLoading) return;
    setTimer(60);
    onResend();
  };

  return (
    <TouchableOpacity onPress={handleResend} disabled={timer > 0 || isLoading}>
      <Text
        style={{ color: timer > 0 ? colors.gray[400] : themeColors.primary }}
        className="text-sm font-bold text-right"
      >
        {timer > 0 ? `Resend OTP in ${timer}s` : 'Resend OTP'}
      </Text>
    </TouchableOpacity>
  );
};

export const ChangeContactScreen: React.FC = () => {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);

  const [step, setStep] = useState<Step>('SELECT');
  const [contactType, setContactType] = useState<ContactType>('email');
  const [savedIdentifier, setSavedIdentifier] = useState('');

  const emailForm = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    defaultValues: { new_email: '', password: '' },
  });

  const phoneForm = useForm<PhoneForm>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { new_phone: '', password: '' },
  });

  const otpForm = useForm<OtpForm>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp_code: '' },
  });

  const syncAndExit = useCallback(async () => {
    try {
      const res = await apiClient.get<{ success: boolean; data: { user: User } }>('/auth/profile');
      if (res.data.success) {
        setUser(res.data.data.user);
      }
    } catch (e) {
      logger.warn('[ChangeContact] Failed to refresh profile:', e);
    }
    router.back();
  }, [setUser, router]);

  // Mutations
  const { mutate: requestEmailChange, isPending: isRequestingEmail } = useAppMutation<
    unknown,
    EmailForm
  >({
    endpoint: '/users/me/change-email/request',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: (_, vars) => {
        setSavedIdentifier(vars.new_email);
        setStep('OTP');
      },
    },
  });

  const { mutate: requestPhoneChange, isPending: isRequestingPhone } = useAppMutation<
    unknown,
    PhoneForm
  >({
    endpoint: '/users/me/change-phone/request',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: (_, vars) => {
        setSavedIdentifier(vars.new_phone);
        setStep('OTP');
      },
    },
  });

  const { mutate: confirmEmailChange, isPending: isConfirmingEmail } = useAppMutation<
    unknown,
    { identifier: string; otp_code: string }
  >({
    endpoint: '/users/me/change-email/confirm',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: { onSuccess: syncAndExit },
  });

  const { mutate: confirmPhoneChange, isPending: isConfirmingPhone } = useAppMutation<
    unknown,
    { identifier: string; otp_code: string }
  >({
    endpoint: '/users/me/change-phone/confirm',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: { onSuccess: syncAndExit },
  });

  const isRequesting = isRequestingEmail || isRequestingPhone;
  const isConfirming = isConfirmingEmail || isConfirmingPhone;

  const handleInputSubmit = (data: EmailForm | PhoneForm) => {
    if (contactType === 'email') {
      requestEmailChange(data as EmailForm);
    } else {
      requestPhoneChange(data as PhoneForm);
    }
  };

  const handleResend = () => {
    if (contactType === 'email') {
      requestEmailChange({ new_email: savedIdentifier, password: emailForm.getValues('password') });
    } else {
      requestPhoneChange({ new_phone: savedIdentifier, password: phoneForm.getValues('password') });
    }
  };

  const handleOtpSubmit = (data: OtpForm) => {
    const payload = { identifier: savedIdentifier, otp_code: data.otp_code };
    if (contactType === 'email') {
      confirmEmailChange(payload);
    } else {
      confirmPhoneChange(payload);
    }
  };

  const handleBack = () => {
    if (step === 'OTP') {
      setStep('INPUT');
      return;
    }
    if (step === 'INPUT') {
      setStep('SELECT');
      return;
    }
    router.back();
  };

  const getHeaderTitle = () => {
    if (step === 'SELECT') return 'Change Contact';
    if (step === 'INPUT') return contactType === 'email' ? 'Update Email' : 'Update Phone';
    return 'Verify OTP';
  };

  return (
    <ScreenContainer>
      <Header className='bg-muted/40' title={getHeaderTitle()} showBackButton onBackPress={handleBack} />
      <ScrollContainer className="py-4">
        {step === 'SELECT' && (
          <View className="space-y-6">
            <View>
              <Text className="text-muted-foreground text-sm font-medium mb-4">
                Select what you would like to update.
              </Text>
            </View>

            <View className="space-y-4">
              {/* Email Selection Card */}
              <SelectionCard
                title="Email Address"
                description="We will send an OTP to your new email"
                icon="mail-outline"
                selected={contactType === 'email'}
                onPress={() => setContactType('email')}
                className="mb-4"
              />

              {/* Phone Selection Card */}
              <SelectionCard
                title="Phone Number"
                description="We will send an OTP via SMS"
                icon="phone-portrait-outline"
                selected={contactType === 'phone'}
                onPress={() => setContactType('phone')}
              />
            </View>

            <View className="mt-8">
              <Button
                label={`Continue with ${contactType === 'email' ? 'Email' : 'Phone'}`}
                onPress={() => setStep('INPUT')}
              />
            </View>
          </View>
        )}

        {step === 'INPUT' && (
          <View className="space-y-6">
            <View>
              <Text className="text-muted-foreground text-sm font-medium mb-4">
                {contactType === 'email'
                  ? 'Enter your new email address.'
                  : 'Enter your new phone number.'}
              </Text>
            </View>

            {contactType === 'email' ? (
              <View className="space-y-4">
                <FormInput
                  control={emailForm.control}
                  name="new_email"
                  label="New Email Address"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <FormInput
                  control={emailForm.control}
                  name="password"
                  label="Current Password"
                  placeholder="Enter your current password"
                  secureTextEntry={true}
                />
              </View>
            ) : (
              <View className="space-y-4">
                <FormPhoneInput
                  control={phoneForm.control}
                  name="new_phone"
                  label="New Phone Number"
                  placeholder="XXXXXXXXXX"
                />
                <FormInput
                  control={phoneForm.control}
                  name="password"
                  label="Current Password"
                  placeholder="Enter your current password"
                  secureTextEntry={true}
                />
              </View>
            )}

            <View className="mt-6">
              <Button
                label="Send OTP"
                onPress={
                  contactType === 'email'
                    ? emailForm.handleSubmit(handleInputSubmit)
                    : phoneForm.handleSubmit(handleInputSubmit)
                }
                loading={isRequesting}
              />
            </View>
          </View>
        )}

        {step === 'OTP' && (
          <View className="space-y-6">
            <View className="items-center py-4">
              <View className="w-16 h-16 rounded-2xl bg-primary/10 items-center justify-center mb-4">
                <Ionicons name="shield-checkmark" size={32} color={colors.primary} />
              </View>
              <Text size="h3" className="font-bold text-center mb-2">
                Verification Required
              </Text>
              <Text className="text-muted-foreground text-center px-4">
                Enter the 4-digit code sent to {savedIdentifier}
              </Text>
            </View>

            <FormOtpInput control={otpForm.control} name="otp_code" length={4} />

            <View className="items-end mt-2 pr-1">
              <ResendButton onResend={handleResend} isLoading={isRequesting} />
            </View>

            <View className="mt-6">
              <Button
                label="Confirm Change"
                onPress={otpForm.handleSubmit(handleOtpSubmit)}
                loading={isConfirming}
              />
            </View>
          </View>
        )}
      </ScrollContainer>
    </ScreenContainer>
  );
};
