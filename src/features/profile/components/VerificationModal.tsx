import React, { useEffect, useState, useRef } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useForm, FormProvider } from 'react-hook-form';
import { httpClient as apiClient } from '@/core/lib/axios';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { FormOtpInput } from '@/components/forms/FormOtpInput';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { ApiResponse } from '@/types/common';
import { useAuthStore } from '@/core/store/auth.store';
import { User } from '@/features/auth/types';

// In VerifyPhoneScreen, resolver is imported from '@hookform/resolvers/zod'
import { zodResolver as resolver } from '@hookform/resolvers/zod';

import { verificationOtpSchema } from '../schemas';
import { VerificationOtpFormValues, VerificationModalProps } from '../types';

export const VerificationModal: React.FC<VerificationModalProps> = ({
  isOpen,
  onClose,
  type,
  identifier,
}) => {
  const [timer, setTimer] = useState(60);
  const hasSentOtpRef = useRef(false);
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isOpen && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOpen, timer]);

  const methods = useForm<VerificationOtpFormValues>({
    resolver: resolver(verificationOtpSchema),
    defaultValues: { otp_code: '' },
  });

  const { handleSubmit, reset, control } = methods;

  // 1. Send/Resend OTP Mutation
  const { mutate: sendOtp, isPending: isSending } = useAppMutation<unknown, { email?: string; phone?: string }>({
    endpoint: type === 'email' ? '/otp/send-email-otp' : '/otp/send-phone-otp',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: () => setTimer(60),
    },
  });

  // 2. Verify OTP Mutation
  const { mutate: verifyOtp, isPending: isVerifying } = useAppMutation<unknown, { identifier: string; otp_code: string }>({
    endpoint: type === 'email' ? '/users/me/verify-email' : '/users/me/verify-phone',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: async () => {
        // Refresh profile to update verified status
        const res = await apiClient.get<ApiResponse<{ user: User }>>('/auth/profile');
        if (res.data.success) {
          setUser(res.data.data.user);
        }
        onClose();
        reset();
      },
    },
  });

  const handleResend = () => {
    if (timer === 0 && !isSending) {
      const payload = type === 'email' ? { email: identifier } : { phone: identifier };
      sendOtp(payload);
    }
  };

  const onSubmit = (data: VerificationOtpFormValues) => {
    verifyOtp({
      identifier,
      otp_code: data.otp_code,
    });
  };

  // Auto-send OTP and reset timer when modal opens
  useEffect(() => {
    if (isOpen) {
      if (!hasSentOtpRef.current && identifier) {
        hasSentOtpRef.current = true;
        setTimer(60);
        const payload = type === 'email' ? { email: identifier } : { phone: identifier };
        sendOtp(payload);
      }
    } else {
      hasSentOtpRef.current = false;
    }
  }, [isOpen, type, identifier, sendOtp]);

  return (
    <AppModal
      visible={isOpen}
      onClose={onClose}
      title={`Verify ${type === 'email' ? 'Email' : 'Phone'}`}
    >
      <FormProvider {...methods}>
        <View className="pb-4">
          <Text className="text-muted-foreground text-sm font-medium mb-4">
            We{"'"}ve sent a 4-digit code to <Text className="font-bold text-foreground">{identifier}</Text>
          </Text>

          <View className="mb-4">
            <FormOtpInput
              control={control}
              name="otp_code"
              label="OTP Code"
            />

            <View className="items-end mt-1 mb-6">
              <TouchableOpacity disabled={timer > 0 || isSending} onPress={handleResend}>
                <Text className={`text-sm font-bold ${timer > 0 ? 'text-muted-foreground' : 'text-primary'}`}>
                  {timer > 0 ? `Resend in ${timer}s` : 'Resend OTP'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Button
            label="Verify Now"
            onPress={handleSubmit(onSubmit)}
            loading={isVerifying}
            disabled={isSending}
          />
        </View>
      </FormProvider>
    </AppModal>
  );
};
