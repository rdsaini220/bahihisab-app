import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path, Rect } from 'react-native-svg';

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

interface ShopAuthPayload {
  accessToken: string;
  refreshToken: string;
  user: User;
  active_shop_id: string | null;
  active_shop_role: ShopRole | null;
  needs_shop_setup: boolean;
}

const RESEND_SECONDS = 30;

export const LoginScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const login = useAuthStore((s) => s.login);
  const setActiveShop = useShopStore((s) => s.setActiveShop);

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const normalizedPhone = `+91${phone.replace(/\D/g, '').slice(-10)}`;

  const handleSendOtp = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      await httpClient.post('/auth/otp/send', {
        mobile_number: normalizedPhone,
      });
      setStep('otp');
      setResendIn(RESEND_SECONDS);
      toast.success('OTP sent to your mobile number');
    } catch {
      toast.error('Unable to send OTP. Please check your number and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otp.replace(/\D/g, '');
    if (cleanOtp.length < 4) {
      toast.error('Please enter the OTP sent to your phone.');
      return;
    }
    setLoading(true);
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
      toast.error('Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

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
            {/* Top Brand Mark (1:1 with docs/ui/1._login_otp_verification/code.html) */}
            <View className="items-center pt-6">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
                <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
                  <Path
                    d="M5 11V7C5 5.89543 5.89543 5 7 5H11"
                    stroke={colors.highlight}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <Path
                    d="M25 5H29C30.1046 5 31 5.89543 31 7V11"
                    stroke={colors.highlight}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <Path
                    d="M31 25V29C31 30.1046 30.1046 31 29 31H25"
                    stroke={colors.highlight}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <Path
                    d="M11 31H7C5.89543 31 5 30.1046 5 29V25"
                    stroke={colors.highlight}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <Rect x={11} y={10} width={14} height={16} rx={2} fill={colors.primary} />
                  <Path
                    d="M14.5 15H21.5M14.5 18.5H19.5M14.5 22H17.5"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
              <Text size="h1" className="mt-4 font-bold text-secondary">
                {BRAND_CONFIG.name}
              </Text>
              <Text size="p2" variant="muted" className="mt-1 text-center">
                Smart Billing, Stock &amp; QR Invoices
              </Text>
            </View>

            {/* Login / OTP Card */}
            <View className="my-8 rounded-3xl border border-border bg-card p-5">
              {step === 'phone' ? (
                <>
                  <Text size="s1" className="font-bold text-foreground">
                    Login with Mobile Number
                  </Text>
                  <Text size="p2" variant="muted" className="mt-1">
                    Enter your 10-digit WhatsApp or mobile number to get a 1-time OTP.
                  </Text>

                  <View className="mt-5 flex-row items-center rounded-2xl border border-border bg-muted px-4">
                    <Text
                      size="p1"
                      className="border-r border-border pr-3 font-bold text-foreground"
                      style={{ fontVariant: ['tabular-nums'] }}>
                      +91
                    </Text>
                    <TextInput
                      value={phone}
                      onChangeText={(val) => setPhone(val.replace(/\D/g, '').slice(0, 10))}
                      placeholder="98765 43210"
                      placeholderTextColor={
                        isDark ? colors.dark.mutedForeground : colors.mutedForeground
                      }
                      keyboardType="phone-pad"
                      maxLength={10}
                      className="min-h-14 flex-1 pl-3 text-base font-semibold text-foreground"
                      style={{ fontVariant: ['tabular-nums'] }}
                      onSubmitEditing={handleSendOtp}
                    />
                  </View>

                  <Pressable
                    onPress={handleSendOtp}
                    disabled={loading || phone.replace(/\D/g, '').length !== 10}
                    className={`mt-5 min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-highlight px-5 active:opacity-80 ${
                      loading || phone.replace(/\D/g, '').length !== 10 ? 'opacity-60' : ''
                    }`}>
                    <Text size="p1" className="font-bold text-highlight-foreground">
                      {loading ? 'Sending OTP...' : 'Send OTP'}
                    </Text>
                    <Ionicons name="arrow-forward" size={18} color={colors.highlightForeground} />
                  </Pressable>
                </>
              ) : (
                <>
                  <View className="flex-row items-center justify-between">
                    <Text size="s1" className="font-bold text-foreground">
                      Verify OTP
                    </Text>
                    <Pressable onPress={() => setStep('phone')} hitSlop={8}>
                      <Text size="l1" variant="primary" className="font-semibold">
                        Change
                      </Text>
                    </Pressable>
                  </View>
                  <Text size="p2" variant="muted" className="mt-1">
                    Sent to {normalizedPhone}
                  </Text>

                  <TextInput
                    value={otp}
                    onChangeText={(val) => setOtp(val.replace(/\D/g, '').slice(0, 6))}
                    placeholder="• • • • • •"
                    placeholderTextColor={
                      isDark ? colors.dark.mutedForeground : colors.mutedForeground
                    }
                    keyboardType="number-pad"
                    maxLength={6}
                    autoFocus
                    textAlign="center"
                    className="mt-5 min-h-14 rounded-2xl border border-border bg-muted px-4 text-2xl font-bold tracking-widest text-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                    onSubmitEditing={handleVerifyOtp}
                  />

                  <Pressable
                    onPress={handleVerifyOtp}
                    disabled={loading || otp.replace(/\D/g, '').length < 4}
                    className={`mt-5 min-h-14 items-center justify-center rounded-2xl bg-highlight px-5 active:opacity-80 ${
                      loading || otp.replace(/\D/g, '').length < 4 ? 'opacity-60' : ''
                    }`}>
                    <Text size="p1" className="font-bold text-highlight-foreground">
                      {loading ? 'Verifying...' : 'Verify & Continue'}
                    </Text>
                  </Pressable>

                  <View className="mt-4 items-center">
                    {resendIn > 0 ? (
                      <Text size="c1" variant="muted">
                        Resend OTP in {resendIn}s
                      </Text>
                    ) : (
                      <Pressable onPress={handleSendOtp} hitSlop={8}>
                        <Text size="l1" variant="primary" className="font-semibold">
                          Resend OTP
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </>
              )}
            </View>

            {/* Trust Footer */}
            <View className="flex-row items-center justify-center gap-2 pb-2">
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.successDark} />
              <Text size="c1" variant="muted" className="font-medium">
                Safe &amp; Secure • Works Offline
              </Text>
            </View>
          </AppContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};
