import React, { useState, useEffect } from 'react';
import { routes } from '@/core/navigation/routes';
import { View, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { FormInput } from '@/components/forms/FormInput';
import { FormOtpInput } from '@/components/forms/FormOtpInput';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { AuthDivider } from './AuthDivider';
import { getDeviceInfo } from '../utils/getDeviceInfo';
import { useAuthStore } from '@/core/store/auth.store';
import { logger } from '@/core/lib/logger';
import { AuthResponse } from '../types';
import { ENV } from '@/core/config/env';
import { requestOtpSchema, RequestOtpFormValues, otpSchema, OtpFormValues } from '../schemas';

interface LoginWithOtpFormProps {
  initialIdentifier?: string;
  skipRequest?: boolean;
  hideChangeIdentifier?: boolean;
  onChangeIdentifierPress?: () => void;
}

export const LoginWithOtpForm: React.FC<LoginWithOtpFormProps> = ({
  initialIdentifier = '',
  skipRequest = false,
  hideChangeIdentifier = false,
  onChangeIdentifierPress
}) => {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [step, setStep] = useState<1 | 2>(skipRequest ? 2 : 1);
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [displayIdentifier, setDisplayIdentifier] = useState(initialIdentifier);
  const [apiMessage, setApiMessage] = useState<string | null>(null);
  const [timer, setTimer] = useState(skipRequest ? 60 : 0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const requestMethods = useForm<RequestOtpFormValues>({
    resolver: zodResolver(requestOtpSchema),
    mode: 'onTouched',
    defaultValues: { identifier: initialIdentifier },
  });

  const verifyMethods = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
    mode: 'onTouched',
    defaultValues: { otp: '' },
  });

  const getCaptchaToken = () => {
    return ENV.ENABLE_RECAPTCHA ? null : null; // TODO: Implement actual Captcha generation here when library is added
  };

  const { mutate: requestOtpMutate, isPending: isRequesting } = useAppMutation<any, { identifier: string; captcha_token: string | null }>({
    endpoint: '/auth/login-with-otp/request-otp',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: (data) => {
        const fallbackToEmail = data?.fallback_to === 'email';
        if (fallbackToEmail && data?.identifier) {
          setDisplayIdentifier(data.identifier);
          setApiMessage("SMS failed. OTP sent to your registered email instead.");
        } else {
          setApiMessage(null);
        }
        setTimer(60);
        setStep(2);
      },
    },
  });

  const { mutate: loginMutate, isPending: isLoggingIn } = useAppMutation<AuthResponse, { identifier: string; otp_code: string; captcha_token: string | null; device_info?: any }>({
    endpoint: '/auth/login-with-otp',
    method: 'POST',
    showErrorToast: true,
    mutationOptions: {
      onSuccess: (data) => {
        if (data?.accessToken) {
          login(data);
          router.replace(routes.tabs.home);
        }
      },
    },
  });

  const onRequestOtp = (data: RequestOtpFormValues) => {
    setIdentifier(data.identifier);
    setDisplayIdentifier(data.identifier);
    requestOtpMutate({
      identifier: data.identifier,
      captcha_token: getCaptchaToken(),
    });
  };

  const onResendOtp = () => {
    if (timer > 0) return;
    requestOtpMutate({
      identifier,
      captcha_token: getCaptchaToken(),
    });
  };

  const onVerifyOtp = async (data: OtpFormValues) => {
    let deviceInfo;
    try {
      deviceInfo = await getDeviceInfo();
    } catch (e) {
      logger.info("Failed to fetch device info", e);
    }
    loginMutate({
      identifier,
      otp_code: data.otp,
      captcha_token: getCaptchaToken(),
      ...(deviceInfo ? { device_info: deviceInfo } : {}),
    });
  };

  return (
    <View className="flex-1">
      {step === 1 ? (
        <FormProvider {...requestMethods}>
          <View>
            <FormInput
              name="identifier"
              label="Email"
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon="mail-outline"
            />
          </View>
          <View className="mt-4">
            <Button
              variant="primary"
              label="Request OTP"
              onPress={requestMethods.handleSubmit(onRequestOtp)}
              loading={isRequesting}
              className="w-full mb-6"
            />
            <View className="mb-6">
              <AuthDivider />
            </View>
            <View className="mb-6">
              <Button
                variant="secondary"
                label="Login with Password"
                onPress={() => router.push(routes.auth.login)}
                className="w-full"
              />
            </View>

            {/* Register Link */}
            <View className="flex-row justify-center">
              <Text variant="muted" size="p2">
                {"Don't have an account? "}
              </Text>
              <TouchableOpacity onPress={() => router.push(routes.auth.register)}>
                <Text variant="primary" size="p2" className="font-semibold">
                  Register
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </FormProvider>
      ) : (
        <FormProvider {...verifyMethods}>
          <View className="space-y-4">
            <View className="mb-2">
              <Text variant="muted" size="p2">
                We&apos;ve sent an OTP to <Text variant="default" size="p2" className="font-semibold">{displayIdentifier}</Text>
              </Text>
              {apiMessage && (
                <View className="mt-2 p-2 bg-orange-100 dark:bg-orange-900/30 rounded-md">
                  <Text size="p2" className="text-orange-600 dark:text-orange-400">
                    {apiMessage}
                  </Text>
                </View>
              )}
            </View>

            <FormOtpInput
              name="otp"
              label="Enter OTP"
              length={4}
            />

            <View className="flex-row justify-end mt-2">
              {timer > 0 ? (
                <Text variant="muted" size="p2">
                  Resend OTP in {timer}s
                </Text>
              ) : (
                <TouchableOpacity onPress={onResendOtp}>
                  <Text variant="primary" size="p2" className="font-semibold">
                    Resend OTP
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View className="mt-8">
            <Button
              variant="primary"
              label={hideChangeIdentifier ? "Verify" : "Verify & Login"}
              onPress={verifyMethods.handleSubmit(onVerifyOtp)}
              loading={isLoggingIn}
              className="w-full mb-6"
            />
            {!hideChangeIdentifier && (
              <View className="flex-row justify-center">
                <TouchableOpacity onPress={() => {
                  if (onChangeIdentifierPress) {
                    onChangeIdentifierPress();
                  } else {
                    setStep(1);
                  }
                }}>
                  <Text variant="primary" size="p2" className="font-semibold">
                    Change Email or Phone
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </FormProvider>
      )}
    </View>
  );
};
