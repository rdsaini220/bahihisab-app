import React, { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import LogoSVG from '@/assets/logo/logo.svg';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { OTPInput } from '@/components/ui/molecules/OTPInput';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import {
  phoneLoginSchema,
  type PhoneLoginFormValues,
} from '@/features/auth/schemas/phoneAuth.schema';
import type { User } from '@/features/auth/types';
import { getDeviceInfo } from '@/features/auth/utils/getDeviceInfo';
import type { ApiResponse } from '@/types/common';
import type { Shop, ShopRole } from '@/types/pos';
import { cn } from '@/utils/cn';

interface SendOtpPayload {
  otp_length?: number;
}

interface ShopAuthPayload {
  accessToken: string;
  refreshToken: string;
  user: User;
  active_shop_id: string | null;
  active_shop_role: ShopRole | null;
  needs_shop_setup: boolean;
}

const DEFAULT_OTP_LENGTH = 4;
const RESEND_SECONDS = 30;
const AUTH_MAX_WIDTH = 480;

function formatIndianPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 5) return clean;
  return `${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export const LoginScreen: React.FC = () => {
  const router = useRouter();
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const login = useAuthStore((s) => s.login);
  const setActiveShop = useShopStore((s) => s.setActiveShop);

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');
  const [otpLength, setOtpLength] = useState<number>(DEFAULT_OTP_LENGTH);
  const [otpError, setOtpError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const {
    control,
    watch,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<PhoneLoginFormValues>({
    defaultValues: { phone: '' },
    mode: 'onChange',
  });

  const rawPhone = watch('phone') ?? '';
  const phoneDigits = rawPhone.replace(/\D/g, '').slice(0, 10);
  const normalizedPhone = `+91${phoneDigits}`;
  const formattedDisplayPhone = `+91 ${formatIndianPhone(phoneDigits)}`;

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleSendOtp = useCallback(async () => {
    const parsed = phoneLoginSchema.safeParse({ phone: rawPhone });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'Enter a valid 10-digit mobile number.';
      setError('phone', { message: msg });
      toast.error(msg);
      return;
    }
    clearErrors('phone');
    setLoading(true);
    setOtpError(false);
    try {
      const res = await httpClient.post<ApiResponse<SendOtpPayload>>('/auth/otp/send', {
        mobile_number: `+91${parsed.data.phone}`,
      });
      const serverLen = res.data?.data?.otp_length;
      setOtpLength(serverLen === 4 || serverLen === 6 ? serverLen : DEFAULT_OTP_LENGTH);
      setOtp('');
      setStep('otp');
      setResendIn(RESEND_SECONDS);
      toast.success('OTP sent to your mobile number');
    } catch {
      toast.error('Unable to send OTP. Please check your number and try again.');
    } finally {
      setLoading(false);
    }
  }, [clearErrors, rawPhone, setError]);

  const handleVerifyOtp = useCallback(
    async (submittedOtp?: string) => {
      const cleanOtp = (submittedOtp ?? otp).replace(/\D/g, '');
      if (cleanOtp.length !== otpLength) {
        setOtpError(true);
        toast.error(`Please enter the ${otpLength}-digit OTP.`);
        return;
      }
      setLoading(true);
      setOtpError(false);
      try {
        const deviceInfo = await getDeviceInfo();
        const res = await httpClient.post<ApiResponse<ShopAuthPayload>>('/auth/otp/verify', {
          mobile_number: normalizedPhone,
          otp_code: cleanOtp,
          device_info: deviceInfo,
        });

        const payload = res.data.data;
        login({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          user: payload.user,
        });

        if (payload.needs_shop_setup || !payload.active_shop_id) {
          router.replace(routes.auth.shopSetup);
          return;
        }

        try {
          const shopRes = await httpClient.get<ApiResponse<Shop>>('/shops/me');
          if (shopRes.data.data) {
            setActiveShop(shopRes.data.data, payload.active_shop_role ?? 'owner');
            router.replace(routes.tabs.home);
            return;
          }
        } catch {
          // Fallback to shop setup if shop profile fetch fails on first sign-in
        }
        router.replace(routes.auth.shopSetup);
      } catch {
        setOtpError(true);
        toast.error('Invalid or expired OTP. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [login, normalizedPhone, otp, otpLength, router, setActiveShop]
  );

  const formattedTimer = `00:${String(resendIn).padStart(2, '0')}`;

  if (step === 'otp') {
    const canVerify = otp.replace(/\D/g, '').length === otpLength && !loading;
    return (
      <ScreenContainer includeSafeArea>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[normalScrollStyle, { flexGrow: 1 }]}
            keyboardShouldPersistTaps="handled">
            <AppContainer maxWidth={AUTH_MAX_WIDTH} className="flex-1 py-4">
              {/* Top Header — matches docs/row/v2/2._otp_verification */}
              <View className="flex-row items-center gap-3 pb-6">
                <Pressable
                  onPress={() => {
                    setStep('phone');
                    setOtpError(false);
                  }}
                  hitSlop={8}
                  className="h-10 w-10 items-center justify-center rounded-full border border-border bg-muted active:opacity-75"
                  accessibilityLabel="Back to mobile number">
                  <Ionicons name="arrow-back" size={20} color={colors.foreground} />
                </Pressable>
                <Text size="h4" className="font-bold text-foreground">
                  Verify Mobile Number
                </Text>
              </View>

              <View className="mb-6 flex-row flex-wrap items-center">
                <Text size="p2" variant="muted">
                  Enter {otpLength}-digit OTP sent to{' '}
                </Text>
                <Text
                  size="p2"
                  className="font-bold text-foreground"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {formattedDisplayPhone}
                </Text>
                <Pressable
                  onPress={() => {
                    setStep('phone');
                    setOtpError(false);
                  }}
                  hitSlop={8}
                  className="ml-2">
                  <Text size="p2" variant="primary" className="font-bold underline">
                    Edit
                  </Text>
                </Pressable>
              </View>

              <OTPInput
                length={otpLength}
                value={otp}
                error={otpError}
                autoFocus
                onChange={(val) => {
                  setOtpError(false);
                  setOtp(val);
                }}
                onComplete={(fullOtp) => {
                  if (!loading) void handleVerifyOtp(fullOtp);
                }}
              />

              {otpError && (
                <Text size="c1" className="mt-3 text-center font-semibold text-error">
                  Incorrect OTP. Please double-check and try again.
                </Text>
              )}

              <View className="mt-5 flex-row items-center justify-between">
                {resendIn > 0 ? (
                  <Text size="p2" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                    Resend OTP in{' '}
                    <Text size="p2" className="font-bold text-foreground">
                      {formattedTimer}
                    </Text>
                  </Text>
                ) : (
                  <Pressable
                    onPress={() => void handleSendOtp()}
                    disabled={loading}
                    hitSlop={8}
                    className="rounded-full bg-emerald-soft px-4 py-1.5 active:opacity-75">
                    <Text size="p2" variant="primary" className="font-bold">
                      Resend OTP
                    </Text>
                  </Pressable>
                )}

                <View className="flex-row items-center gap-1 rounded-full bg-emerald-soft px-3 py-1">
                  <Ionicons name="chatbubble-ellipses-outline" size={13} color={colors.primary} />
                  <Text size="c1" variant="primary" className="font-semibold">
                    Auto-read SMS
                  </Text>
                </View>
              </View>
            </AppContainer>
          </ScrollView>
        </KeyboardAvoidingView>

        <ScreenFooter variant="background" withBorder={false}>
          <AppContainer maxWidth={AUTH_MAX_WIDTH} className="px-0">
            <Button
              label={loading ? 'Verifying...' : 'Verify & Continue'}
              variant="secondary"
              loading={loading}
              disabled={!canVerify}
              onPress={() => void handleVerifyOtp()}
              rightIcon={
                <Ionicons name="arrow-forward" size={18} color={colors.highlight} />
              }
            />
            <View className="mt-3 flex-row items-center justify-center gap-1.5">
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
              <Text size="c1" variant="muted">
                Safe &amp; Secure • {BRAND_CONFIG.slug}.com
              </Text>
            </View>
          </AppContainer>
        </ScreenFooter>
      </ScreenContainer>
    );
  }

  const canSend = phoneDigits.length === 10 && !loading;

  return (
    <ScreenContainer includeSafeArea>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[normalScrollStyle, { flexGrow: 1, justifyContent: 'center' }]}
          keyboardShouldPersistTaps="handled">
          <AppContainer maxWidth={AUTH_MAX_WIDTH} className="gap-8 py-6">
            {/* Brand Header — matches docs/row/v2/1._login_otp_verification */}
            <View className="items-center">
              <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-3xl border border-border bg-card p-2">
                <LogoSVG width={62} height={62} />
              </View>
              <Text size="h1" className="mt-4 font-bold tracking-tight text-foreground">
                {BRAND_CONFIG.namePrefix}
                <Text size="h1" className="font-bold tracking-tight text-primary">
                  {BRAND_CONFIG.nameAccent}
                </Text>
              </Text>
              <Text size="p2" variant="muted" className="mt-1 text-center">
                Simple Scan &amp; Bill for Your Shop
              </Text>
            </View>

            {/* Mobile Login Card using global <Input /> & React Hook Form + Zod */}
            <View className="rounded-3xl border border-border bg-card p-5">
              <Text size="s1" className="font-bold text-foreground">
                Login with Mobile
              </Text>
              <Text size="p2" variant="muted" className="mt-1">
                We will send a {otpLength}-digit OTP to verify your shop
              </Text>

              <Text size="l1" className="mb-2 mt-5 font-semibold text-foreground">
                Mobile Number
              </Text>

              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    value={formatIndianPhone(value)}
                    onChangeText={(text) => {
                      clearErrors('phone');
                      onChange(text.replace(/\D/g, '').slice(0, 10));
                    }}
                    onBlur={onBlur}
                    placeholder="98765 43210"
                    keyboardType="phone-pad"
                    maxLength={11}
                    textContentType="telephoneNumber"
                    autoComplete="tel"
                    returnKeyType="done"
                    error={Boolean(errors.phone)}
                    onSubmitEditing={() => void handleSendOtp()}
                    leftSlot={
                      <View className="flex-row items-center border-r border-border pr-3">
                        <Text
                          size="p1"
                          className="font-bold text-foreground"
                          style={{ fontVariant: ['tabular-nums'] }}>
                          +91
                        </Text>
                      </View>
                    }
                    rightSlot={
                      phoneDigits.length === 10 ? (
                        <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                      ) : undefined
                    }
                    inputStyle={{ fontVariant: ['tabular-nums'], fontWeight: '700' }}
                  />
                )}
              />

              {errors.phone?.message && (
                <Text size="c1" className="mt-2 font-semibold text-error">
                  {errors.phone.message}
                </Text>
              )}
            </View>
          </AppContainer>
        </ScrollView>
      </KeyboardAvoidingView>

      <ScreenFooter variant="background" withBorder={false}>
        <AppContainer maxWidth={AUTH_MAX_WIDTH} className="px-0">
          <Pressable
            onPress={() => void handleSendOtp()}
            disabled={!canSend}
            className={cn(
              'min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-secondary px-5 active:opacity-85',
              !canSend && 'opacity-50'
            )}>
            <Text size="p1" className="font-bold text-white">
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={colors.highlight} />
          </Pressable>
          <View className="mt-3 flex-row items-center justify-center gap-1.5">
            <Ionicons name="shield-checkmark-outline" size={15} color={colors.primary} />
            <Text size="c1" variant="muted" className="font-medium">
              Works Offline • Free to Start
            </Text>
          </View>
        </AppContainer>
      </ScreenFooter>
    </ScreenContainer>
  );
};
