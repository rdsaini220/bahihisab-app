import React, { useState, useEffect, useCallback } from 'react';
import { routes } from '@/core/navigation/routes';
import { View, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { FormOtpInput } from '@/components/forms/FormOtpInput';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useAuthStore } from '@/core/store/auth.store';
import { AuthLayout } from '../components/AuthLayout';
import { AuthTopBar } from '../components/AuthTopBar';
import { AuthHeader } from '../components/AuthHeader';
import { otpSchema, OtpFormValues } from '../schemas';

export const VerifyPhoneScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; phone?: string }>();
  const [timer, setTimer] = useState<number>(60);

  const login = useAuthStore((state) => state.login);
  const user = useAuthStore((state) => state.user);
  const tempAuthData = useAuthStore((state) => state.tempAuthData);

  const displayPhone = params.phone || user?.phone || tempAuthData?.user?.phone || '';

  // Cooldown Timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const methods = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      otp: '',
    },
  });

  const { mutate: sendOtp, isPending: isSendingOtp } = useAppMutation<void, { phone: string }>({
    endpoint: '/otp/send-phone-otp',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: () => {
        setTimer(60);
      },
    },
  });

  const { mutate: verifyOtp, isPending: isVerifying } = useAppMutation<void, { phone: string; otp_code: string }>({
    endpoint: '/otp/verify-phone-otp',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: () => {
        // Phone is verified, log in permanently
        if (tempAuthData) {
          login(tempAuthData);
          router.replace(routes.tabs.home);
        } else {
          router.replace(routes.auth.login);
        }
      },
    },
  });

  const onVerifySubmit = useCallback((data: OtpFormValues) => {
    if (displayPhone) {
      verifyOtp({ phone: displayPhone, otp_code: data.otp });
    }
  }, [displayPhone, verifyOtp]);

  const handleResendOtp = useCallback(() => {
    if (displayPhone && timer === 0) {
      sendOtp({ phone: displayPhone });
    }
  }, [displayPhone, timer, sendOtp]);

  return (
    <AuthLayout
      header={
        <AuthTopBar
          rightButtonText={'Login'}
          onRightButtonPress={() => router.replace(routes.auth.login)}
        />
      }
    >
      <FormProvider {...methods}>
        <View className="flex-1">
          <View>
            {/* 1. Header */}
            <AuthHeader
              title="Verify Phone"
              subtitle={`Code sent to ${displayPhone || 'your phone number'}`}
            />

            {/* 2. OTP Form Input */}
            <View className="mt-4">
              <FormOtpInput
                name="otp"
                label="Enter OTP Code"
                length={4}
              />

              {/* Resend Link */}
              <View className="items-end mt-1 mb-2 px-1">
                <TouchableOpacity
                  onPress={handleResendOtp}
                  disabled={timer > 0 || isSendingOtp}
                >
                  <Text
                    variant={timer > 0 ? 'muted' : 'primary'}
                    size="p2"
                    className="font-bold"
                  >
                    {timer > 0 ? `Resend OTP in ${timer}s` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Actions */}
          <View className="mt-4">
            <Button
              variant="primary"
              label="Verify & Complete"
              onPress={methods.handleSubmit(onVerifySubmit)}
              loading={isVerifying}
              className="w-full mb-6"
            />
          </View>
        </View>
      </FormProvider>
    </AuthLayout>
  );
};
