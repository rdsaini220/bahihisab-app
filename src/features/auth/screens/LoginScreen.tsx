import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import LogoSVG from '@/assets/logo/logo.svg';
import { OTPInput } from '@/components/ui/molecules/OTPInput';
import { toast } from '@/components/primitives/toast';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import { getDeviceInfo } from '@/features/auth/utils/getDeviceInfo';
import type { User } from '@/features/auth/types';
import type { ApiResponse } from '@/types/common';
import type { Shop, ShopRole } from '@/types/pos';

interface SendOtpPayload {
  identifier?: string;
  masked_identifier?: string;
  phone?: string;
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

function formatIndianPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 5) return clean;
  return `${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export const LoginScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const login = useAuthStore((s) => s.login);
  const setActiveShop = useShopStore((s) => s.setActiveShop);

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpLength, setOtpLength] = useState<number>(DEFAULT_OTP_LENGTH);
  const [otpError, setOtpError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const phoneDigits = phone.replace(/\D/g, '').slice(0, 10);
  const normalizedPhone = `+91${phoneDigits}`;
  const formattedDisplayPhone = `+91 ${formatIndianPhone(phoneDigits)}`;

  const handleSendOtp = useCallback(async () => {
    if (phoneDigits.length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    setOtpError(false);
    try {
      const res = await httpClient.post<ApiResponse<SendOtpPayload>>('/auth/otp/send', {
        mobile_number: normalizedPhone,
      });
      const serverLen = res.data?.data?.otp_length;
      if (serverLen === 4 || serverLen === 6) {
        setOtpLength(serverLen);
      } else {
        setOtpLength(DEFAULT_OTP_LENGTH);
      }
      setOtp('');
      setStep('otp');
      setResendIn(RESEND_SECONDS);
      toast.success('OTP sent to your mobile number');
    } catch {
      toast.error('Unable to send OTP. Please check your number and try again.');
    } finally {
      setLoading(false);
    }
  }, [normalizedPhone, phoneDigits.length]);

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
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[normalScrollStyle, { flexGrow: 1, justifyContent: 'space-between' }]}
            keyboardShouldPersistTaps="handled">
            <AppContainer className="flex-1 justify-between py-4">
              {/* Top Header — matches docs/row/v2/2._otp_verification */}
              <View>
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

                {/* Real Concept C Logo Mark */}
                <View className="mb-6 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
                  <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-border bg-white p-1">
                    <LogoSVG width={36} height={36} />
                  </View>
                  <View className="flex-1">
                    <Text size="p2" className="font-bold text-foreground">
                      Enter {otpLength}-digit OTP
                    </Text>
                    <View className="mt-0.5 flex-row flex-wrap items-center">
                      <Text size="c1" variant="muted">
                        Sent to{' '}
                      </Text>
                      <Text
                        size="c1"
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
                        <Text size="c1" variant="primary" className="font-bold underline">
                          Edit
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>

                {/* Dynamic 4-digit or 6-digit OTP Boxes */}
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
                    if (!loading) {
                      void handleVerifyOtp(fullOtp);
                    }
                  }}
                />

                {otpError && (
                  <Text size="c1" className="mt-3 text-center font-semibold text-error-dark">
                    Incorrect OTP. Please double-check and try again.
                  </Text>
                )}

                <View className="mt-6 items-center">
                  {resendIn > 0 ? (
                    <Text
                      size="p2"
                      variant="muted"
                      style={{ fontVariant: ['tabular-nums'] }}>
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
                      className="rounded-full bg-emerald-soft px-4 py-2 active:opacity-75">
                      <Text size="p2" variant="primary" className="font-bold">
                        Resend OTP
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>

              {/* Bottom Verify CTA */}
              <View className="pt-6">
                <Pressable
                  onPress={() => void handleVerifyOtp()}
                  disabled={!canVerify}
                  className={`min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-highlight px-5 active:opacity-80 ${
                    !canVerify ? 'opacity-50' : ''
                  }`}>
                  <Text size="p1" className="font-bold text-highlight-foreground">
                    {loading ? 'Verifying...' : 'Verify & Continue'}
                  </Text>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color={colors.highlightForeground}
                  />
                </Pressable>
                <View className="mt-4 flex-row items-center justify-center gap-1.5">
                  <Ionicons name="shield-checkmark-outline" size={15} color={colors.successDark} />
                  <Text size="c1" variant="muted" className="font-medium">
                    Safe &amp; Secure • Auto-detects {otpLength}-digit SMS OTP
                  </Text>
                </View>
              </View>
            </AppContainer>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    );
  }

  const canSend = phoneDigits.length === 10 && !loading;

  return (
    <ScreenContainer includeSafeArea>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[normalScrollStyle, { flexGrow: 1, justifyContent: 'space-between' }]}
          keyboardShouldPersistTaps="handled">
          <AppContainer className="flex-1 justify-between py-6">
            {/* Top Brand Mark — Real BahiHisab Concept C Logo */}
            <View className="items-center pt-6">
              <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-border bg-white p-2.5">
                <LogoSVG width={74} height={74} />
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

            {/* Mobile Entry Card */}
            <View className="my-8 rounded-3xl border border-border bg-card p-5">
              <Text size="s1" className="font-bold text-foreground">
                Login with Mobile Number
              </Text>
              <Text size="p2" variant="muted" className="mt-1">
                Enter your 10-digit mobile or WhatsApp number to get a one-time OTP.
              </Text>

              <View className="mt-5 flex-row items-center rounded-2xl border border-border bg-muted px-4">
                <View className="flex-row items-center border-r border-border pr-3">
                  <Text
                    size="p1"
                    className="font-bold text-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}>
                    +91
                  </Text>
                </View>
                <TextInput
                  value={formatIndianPhone(phoneDigits)}
                  onChangeText={(val) => setPhone(val.replace(/\D/g, '').slice(0, 10))}
                  placeholder="98765 43210"
                  placeholderTextColor={
                    isDark ? colors.dark.mutedForeground : colors.mutedForeground
                  }
                  keyboardType="phone-pad"
                  maxLength={11}
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  className="min-h-14 flex-1 pl-3 text-lg font-bold tracking-wide text-foreground"
                  style={{ fontVariant: ['tabular-nums'] }}
                  onSubmitEditing={() => void handleSendOtp()}
                />
                {phoneDigits.length === 10 && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.successDark} />
                )}
              </View>

              <Pressable
                onPress={() => void handleSendOtp()}
                disabled={!canSend}
                className={`mt-5 min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-highlight px-5 active:opacity-80 ${
                  !canSend ? 'opacity-50' : ''
                }`}>
                <Text size="p1" className="font-bold text-highlight-foreground">
                  {loading ? 'Sending OTP...' : 'Send OTP'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={colors.highlightForeground} />
              </Pressable>
            </View>

            {/* Trust Footer */}
            <View className="items-center gap-2 pb-2">
              <View className="flex-row items-center gap-2">
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.successDark} />
                <Text size="c1" variant="muted" className="font-medium">
                  Works Offline • Free to Start
                </Text>
              </View>
            </View>
          </AppContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};
