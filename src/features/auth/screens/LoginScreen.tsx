import React, { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

import LogoSVG from '@/assets/logo/logo.svg';
import { toast } from '@/components/primitives/toast';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { AmbientLeafGradient } from '@/components/ui/decorations/AmbientLeafGradient';
import { OTPInput } from '@/components/ui/molecules/OTPInput';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import { getApiErrorMessage } from '@/core/utils/apiError';
import { TermsConsentCheckbox } from '@/features/auth/components/TermsConsentCheckbox';
import {
  getIndianMobileError,
  INDIAN_MOBILE_REGEX,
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
  shops?: Array<{ shop_id: string; shop_name?: string; role?: ShopRole }>;
}

const DEFAULT_OTP_LENGTH = 4;
const RESEND_SECONDS = 30;
const AUTH_MAX_WIDTH = 480;
const TERMS_POLICY_VERSION = '1.0';

const HERO_PILLS = [
  { icon: 'cloud-offline-outline' as const, label: 'Offline Ready' },
  { icon: 'qr-code-outline' as const, label: 'UPI QR Bills' },
  { icon: 'storefront-outline' as const, label: 'Multi-Shop' },
];

function formatIndianPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 10);
  return clean.length <= 5 ? clean : `${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export const LoginScreen: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { headerTopPadding, footerBottomPadding } = useSafeAreaPadding();
  const login = useAuthStore((s) => s.login);
  const setActiveShop = useShopStore((s) => s.setActiveShop);

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');
  const [otpLength, setOtpLength] = useState<number>(DEFAULT_OTP_LENGTH);
  const [otpErrorMessage, setOtpErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const {
    control,
    watch,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<PhoneLoginFormValues>({
    defaultValues: { phone: '', terms_accepted: false },
    mode: 'onChange',
  });

  const rawPhone = watch('phone') ?? '';
  const termsAccepted = watch('terms_accepted') ?? false;
  const phoneDigits = rawPhone.replace(/\D/g, '').slice(0, 10);
  const isValidIndianPhone = INDIAN_MOBILE_REGEX.test(phoneDigits);
  const startsWithInvalidDigit = phoneDigits.length > 0 && !/^[6-9]/.test(phoneDigits);
  const livePhoneError =
    errors.phone?.message ??
    (startsWithInvalidDigit ? getIndianMobileError(phoneDigits) : null);
  const normalizedPhone = `+91${phoneDigits}`;
  const formattedDisplayPhone = `+91 ${formatIndianPhone(phoneDigits)}`;

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleSendOtp = useCallback(async () => {
    const parsed = phoneLoginSchema.safeParse({
      phone: rawPhone,
      terms_accepted: termsAccepted,
    });
    if (!parsed.success) {
      const phoneIssue = parsed.error.issues.find((i) => i.path[0] === 'phone');
      const termsIssue = parsed.error.issues.find((i) => i.path[0] === 'terms_accepted');
      if (phoneIssue) setError('phone', { message: phoneIssue.message });
      if (termsIssue) setError('terms_accepted', { message: termsIssue.message });
      toast.error(parsed.error.issues[0]?.message ?? 'Please review the form and try again.');
      return;
    }
    clearErrors(['phone', 'terms_accepted']);
    setLoading(true);
    setOtpErrorMessage(null);
    try {
      const res = await httpClient.post<ApiResponse<SendOtpPayload>>('/auth/otp/send', {
        mobile_number: `+91${parsed.data.phone}`,
      });
      const serverLen = res.data?.data?.otp_length;
      setOtpLength(serverLen === 4 || serverLen === 6 ? serverLen : DEFAULT_OTP_LENGTH);
      setOtp('');
      setStep('otp');
      setResendIn(RESEND_SECONDS);
      toast.success(res.data?.message || 'OTP sent to your mobile number');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to send OTP. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [clearErrors, rawPhone, setError, termsAccepted]);

  const handleVerifyOtp = useCallback(
    async (submittedOtp?: string) => {
      const cleanOtp = (submittedOtp ?? otp).replace(/\D/g, '');
      if (cleanOtp.length !== otpLength) {
        const msg = `Please enter the ${otpLength}-digit OTP.`;
        setOtpErrorMessage(msg);
        toast.error(msg);
        return;
      }
      setLoading(true);
      setOtpErrorMessage(null);
      try {
        const deviceInfo = await getDeviceInfo();
        const res = await httpClient.post<ApiResponse<ShopAuthPayload>>('/auth/otp/verify', {
          mobile_number: normalizedPhone,
          otp_code: cleanOtp,
          device_info: deviceInfo,
          terms_accepted: true,
          policy_version: TERMS_POLICY_VERSION,
        });

        const payload = res.data.data;
        login({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          user: payload.user,
        });

        const existingShops = payload.shops ?? [];
        if (payload.needs_shop_setup || (existingShops.length === 0 && !payload.active_shop_id)) {
          router.replace(routes.auth.shopSetup);
          return;
        }

        let targetRole = payload.active_shop_role ?? existingShops[0]?.role ?? 'owner';
        // Safety net: if backend ever omits active_shop_id despite existing shops, auto-switch to first shop.
        if (!payload.active_shop_id && existingShops[0]?.shop_id) {
          try {
            const sw = await httpClient.post<
              ApiResponse<{ accessToken: string; refreshToken: string; active_shop_role?: 'owner' | 'manager' | 'cashier' | 'stock_manager' | 'accountant' }>
            >('/auth/switch-shop', { shop_id: existingShops[0].shop_id });
            if (sw.data.data?.accessToken) {
              login({
                accessToken: sw.data.data.accessToken,
                refreshToken: sw.data.data.refreshToken,
                user: payload.user,
              });
              if (sw.data.data.active_shop_role) {
                targetRole = sw.data.data.active_shop_role;
              }
            }
          } catch {
            // Fall through and let /shops/me attempt load
          }
        }

        try {
          const shopRes = await httpClient.get<ApiResponse<Shop>>('/shops/me');
          if (shopRes.data.data) {
            setActiveShop(shopRes.data.data, targetRole);
            router.replace(routes.tabs.home);
            return;
          }
        } catch {
          // Do NOT force shop setup if user already has shops — take them home and let ShopProvider recover
          if (existingShops.length > 0) {
            router.replace(routes.tabs.home);
            return;
          }
        }
        router.replace(routes.auth.shopSetup);
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Invalid or expired OTP.');
        setOtpErrorMessage(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [login, normalizedPhone, otp, otpLength, router, setActiveShop]
  );

  const handleBackToPhone = () => {
    setStep('phone');
    setOtpErrorMessage(null);
  };

  const formattedTimer = `00:${String(resendIn).padStart(2, '0')}`;
  const canSend = isValidIndianPhone && termsAccepted && !loading;
  const canVerify = otp.replace(/\D/g, '').length === otpLength && !loading;
  const glassPillClass = isDark ? 'border-white/15 bg-white/10' : 'border-border/60 bg-white/80';

  return (
    <View className="flex-1 bg-background">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}>
          {/* Shared fixed-height BahiPen LandscapeBackground hero (no jump between Login & OTP) */}
          <View
            className="relative overflow-hidden"
            style={{
              paddingTop: headerTopPadding + 14,
              paddingBottom: 48,
              minHeight: headerTopPadding + 260,
            }}>
            <AmbientLeafGradient variant="hero" />

            <AppContainer maxWidth={AUTH_MAX_WIDTH} className="flex-1 justify-center">
              {step === 'otp' ? (
                <View className="flex-1 justify-between py-1">
                  <View className="flex-row items-center justify-between">
                    <Pressable
                      onPress={handleBackToPhone}
                      hitSlop={8}
                      className={cn(
                        'h-10 w-10 items-center justify-center rounded-full border active:opacity-75',
                        glassPillClass
                      )}
                      accessibilityLabel="Back to mobile number">
                      <Ionicons name="arrow-back" size={20} color={colors.foreground} />
                    </Pressable>

                    <View
                      className={cn(
                        'flex-row items-center gap-1.5 rounded-full border px-3 py-1',
                        isDark ? 'border-white/15 bg-white/10' : 'border-border/60 bg-white/95'
                      )}>
                      <Ionicons name="chatbox-ellipses-outline" size={13} color={colors.primary} />
                      <Text size="c1" variant="primary" className="font-bold">SMS OTP</Text>
                    </View>
                  </View>

                  <View className="pb-1 pt-8">
                    <Text size="h2" className="font-bold tracking-tight text-foreground">
                      Verify Mobile
                    </Text>

                    <Text size="p2" variant="muted" className="mt-1.5">
                      Enter {otpLength}-digit OTP sent to
                    </Text>
                    <View className="mt-1 flex-row items-center gap-2">
                      <Text
                        size="p1"
                        className="font-bold text-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}>
                        {formattedDisplayPhone}
                      </Text>
                      <Pressable
                        onPress={handleBackToPhone}
                        hitSlop={8}
                        className={cn('rounded-full border px-2.5 py-0.5 active:opacity-75', glassPillClass)}>
                        <Text size="c1" variant="primary" className="font-bold">Edit</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              ) : (
                <View className="items-center py-3">
                  <View
                    className={cn(
                      'h-20 w-20 items-center justify-center rounded-3xl border bg-white p-2.5',
                      isDark ? 'border-white/15' : 'border-primary/15'
                    )}>
                    <LogoSVG width={54} height={54} />
                  </View>

                  <Text size="h1" className="mt-4 font-bold tracking-tight text-foreground">
                    {BRAND_CONFIG.namePrefix}
                    <Text size="h1" className="font-bold tracking-tight text-primary">{BRAND_CONFIG.nameAccent}</Text>
                  </Text>
                  <Text size="p2" variant="muted" className="mt-1 text-center">Simple Scan &amp; Bill for Your Shop</Text>

                  <View className="mt-5 flex-row flex-wrap items-center justify-center gap-2">
                    {HERO_PILLS.map((pill) => (
                      <View
                        key={pill.label}
                        className={cn('flex-row items-center gap-1.5 rounded-full border px-3 py-1.5', glassPillClass)}>
                        <Ionicons name={pill.icon} size={13} color={colors.primary} />
                        <Text size="c1" className="font-semibold text-foreground">{pill.label}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </AppContainer>
          </View>

          {/* Elevated overlapping sheet — clean open canvas inside */}
          <View
            className="-mt-6 flex-1 rounded-t-3xl border-t border-border/60 bg-background pt-7"
            style={{ paddingBottom: Math.max(footerBottomPadding, 22) }}>
            <AppContainer maxWidth={AUTH_MAX_WIDTH} className="flex-1 justify-between">
              {step === 'otp' ? (
                <View>
                  <Text size="l1" className="mb-3 font-semibold text-foreground">
                    Enter {otpLength}-Digit OTP
                  </Text>

                  <OTPInput
                    length={otpLength}
                    value={otp}
                    error={Boolean(otpErrorMessage)}
                    autoFocus
                    onChange={(val) => {
                      setOtpErrorMessage(null);
                      setOtp(val);
                    }}
                    onComplete={(fullOtp) => {
                      if (!loading) void handleVerifyOtp(fullOtp);
                    }}
                  />

                  {otpErrorMessage ? (
                    <Text size="c1" className="mt-3 text-center font-semibold text-error">
                      {otpErrorMessage}
                    </Text>
                  ) : null}

                  <View className="mt-6 flex-row items-center justify-between">
                    {resendIn > 0 ? (
                      <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                        Resend OTP in <Text size="c1" className="font-bold text-foreground">{formattedTimer}</Text>
                      </Text>
                    ) : (
                      <Pressable onPress={() => void handleSendOtp()} disabled={loading} hitSlop={8} className="rounded-full bg-emerald-soft px-3.5 py-1.5 active:opacity-75">
                        <Text size="c1" variant="primary" className="font-bold">Resend OTP</Text>
                      </Pressable>
                    )}
                    <View className="flex-row items-center gap-1 rounded-full bg-emerald-soft px-3 py-1">
                      <Ionicons name="flash-outline" size={12} color={colors.primary} />
                      <Text size="c1" variant="primary" className="font-semibold">Auto-read SMS</Text>
                    </View>
                  </View>
                </View>
              ) : (
                <View>
                  <Text size="h3" className="font-bold tracking-tight text-foreground">
                    Login with Mobile
                  </Text>
                  <Text size="p2" variant="muted" className="mt-1">
                    Get a {otpLength}-digit OTP to verify your shop.
                  </Text>

                  <Text size="l1" className="mb-2 mt-6 font-semibold text-foreground">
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
                        placeholderTextColor={
                          isDark ? `${colors.dark.mutedForeground}80` : `${colors.mutedForeground}85`
                        }
                        keyboardType="phone-pad"
                        maxLength={11}
                        textContentType="telephoneNumber"
                        autoComplete="tel"
                        returnKeyType="done"
                        onSubmitEditing={() => void handleSendOtp()}
                        className="min-h-16 rounded-2xl bg-muted/45"
                        leftSlot={
                          <View className="flex-row items-center gap-2 pr-1">
                            <Text size="p1">🇮🇳</Text>
                            <Text
                              size="p1"
                              className="font-bold text-foreground"
                              style={{ fontVariant: ['tabular-nums'], fontSize: 17 }}>
                              +91
                            </Text>
                            <View className="ml-1 h-6 w-px bg-border" />
                          </View>
                        }
                        rightSlot={
                          isValidIndianPhone ? (
                            <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                          ) : livePhoneError ? (
                            <Ionicons name="alert-circle" size={22} color={colors.error} />
                          ) : undefined
                        }
                        inputStyle={{
                          fontVariant: ['tabular-nums'],
                          fontWeight: phoneDigits.length > 0 ? '700' : '400',
                          fontSize: 17,
                          letterSpacing: 0.6,
                          paddingVertical: 15,
                        }}
                      />
                    )}
                  />

                  {livePhoneError ? (
                    <View className="ml-1 mt-2 flex-row items-center gap-1.5">
                      <Ionicons name="alert-circle-outline" size={14} color={colors.error} />
                      <Text size="c1" className="font-semibold text-error">
                        {livePhoneError}
                      </Text>
                    </View>
                  ) : null}

                  <Controller
                    control={control}
                    name="terms_accepted"
                    render={({ field: { value, onChange } }) => (
                      <TermsConsentCheckbox
                        value={value}
                        error={errors.terms_accepted?.message}
                        onToggle={() => {
                          const next = !value;
                          onChange(next);
                          if (next) clearErrors('terms_accepted');
                        }}
                      />
                    )}
                  />
                </View>
              )}

              {/* Anchored Bottom CTA & Trust Line */}
              <View className="gap-3 pt-8">
                {step === 'otp' ? (
                  <Pressable
                    onPress={() => void handleVerifyOtp()}
                    disabled={!canVerify}
                    className={cn(
                      'min-h-14 flex-row items-center justify-center gap-2 rounded-full px-6 active:opacity-85',
                      canVerify ? 'bg-highlight' : 'border border-border bg-muted'
                    )}>
                    <Text size="p1" className={cn('font-bold', canVerify ? 'text-secondary' : 'text-muted-foreground')}>
                      {loading ? t('common.loading') : t('auth.verifyOtp')}
                    </Text>
                    <Ionicons name="arrow-forward" size={18} color={canVerify ? colors.secondary : colors.mutedForeground} />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => void handleSendOtp()}
                    disabled={!canSend}
                    className={cn(
                      'min-h-14 flex-row items-center justify-center gap-2 rounded-full px-6 active:opacity-85',
                      canSend ? 'bg-secondary' : 'border border-border bg-muted'
                    )}>
                    <Text size="p1" className={cn('font-bold', canSend ? 'text-white' : 'text-muted-foreground')}>
                      {loading ? t('common.loading') : t('auth.sendOtp')}
                    </Text>
                    <Ionicons name="arrow-forward" size={18} color={canSend ? colors.highlight : colors.mutedForeground} />
                  </Pressable>
                )}

                <View className="flex-row items-center justify-center gap-1.5">
                  <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
                  <Text size="c1" variant="muted" className="font-medium">
                    {t('auth.trustBadge')}
                  </Text>
                </View>
              </View>
            </AppContainer>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
