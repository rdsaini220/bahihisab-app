import React, { useEffect, useRef, useCallback, useState } from 'react';
import { View, Switch, TouchableOpacity } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as z from 'zod';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Header } from '@/components/ui/organisms/Header';
import { LanguagePickerSheet } from '@/components/ui/modals/LanguagePickerSheet';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { getLocaleOption } from '@/core/i18n';
import { useShopStore } from '@/core/store/shop.store';
import { useAuthStore } from '@/core/store/auth.store';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { User } from '@/features/auth/types';
import { useTheme } from '@/core/hooks/useTheme';
import { storageService } from '@/core/lib/storage';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { httpClient } from '@/core/lib/axios';
import { logger } from '@/core/lib/logger';

const POS_PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI', icon: 'qr-code-outline' as const },
  { value: 'cash', label: 'Cash', icon: 'cash-outline' as const },
  { value: 'card', label: 'Card', icon: 'card-outline' as const },
  { value: 'credit', label: 'Udhar', icon: 'time-outline' as const },
];

const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark']),
  notification_enabled: z.boolean(),
  payment_method: z.string().min(1, 'Payment method is required'),
  language: z.string(),
  timezone: z.string(),
});

type PreferencesFormValues = z.infer<typeof preferencesSchema>;

export const PreferencesScreen: React.FC = () => {
  const { setTheme, isDark, colors: themeColors } = useTheme();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const isInitialMount = useRef(true);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initialTheme: 'light' | 'dark' =
    (user?.preferences?.theme as 'light' | 'dark') || (isDark ? 'dark' : 'light');
  const latestThemeRef = useRef<'light' | 'dark'>(initialTheme);

  const { control, handleSubmit, reset, setValue } = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      theme: initialTheme,
      notification_enabled: user?.preferences?.notification_enabled ?? true,
      payment_method: user?.preferences?.payment_method || 'UPI',
      language: user?.preferences?.language || 'en',
      timezone: user?.preferences?.timezone || 'UTC',
    },
  });

  // Flush any pending background sync if component unmounts
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        const finalTheme = latestThemeRef.current;
        httpClient
          .patch('/users/me/profile', {
            preferences: { theme: finalTheme },
          })
          .catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (isInitialMount.current && user?.preferences) {
      isInitialMount.current = false;
      const themeVal = (user.preferences.theme as 'light' | 'dark') || (isDark ? 'dark' : 'light');
      latestThemeRef.current = themeVal;
      reset({
        theme: themeVal,
        notification_enabled: user.preferences.notification_enabled ?? true,
        payment_method: user.preferences.payment_method || 'UPI',
        language: user.preferences.language || 'en',
        timezone: user.preferences.timezone || 'UTC',
      });
    }
  }, [user, reset, isDark]);

  // Immediately toggle theme and persist to mobile cache (no Save button required)
  const handleThemeToggle = useCallback(
    (isDarkMode: boolean) => {
      const nextTheme: 'light' | 'dark' = isDarkMode ? 'dark' : 'light';
      latestThemeRef.current = nextTheme;

      // 1. Update react-hook-form value
      setValue('theme', nextTheme, { shouldDirty: true });

      // 2. Immediately update ThemeProvider & NativeWind color scheme + mobile cache
      setTheme(nextTheme);

      // 3. Update local user state in auth store (persisted to device disk via authMultiplexStorage)
      const currentUser = useAuthStore.getState().user;
      if (currentUser) {
        setUser({
          ...currentUser,
          preferences: {
            ...currentUser.preferences,
            theme: nextTheme,
          },
        });
      }

      // 4. Debounced silent background sync to API (prevents race conditions on rapid taps)
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      syncTimeoutRef.current = setTimeout(() => {
        syncTimeoutRef.current = null;
        httpClient
          .patch('/users/me/profile', {
            preferences: {
              theme: nextTheme,
            },
          })
          .catch((err) => {
            if (__DEV__) {
              logger.warn('Silent theme background sync skipped or failed:', err);
            }
          });
      }, 500);
    },
    [setTheme, setValue, setUser]
  );

  const { mutate: updatePreferences, isPending: isUpdating } = useAppMutation<
    User,
    { preferences: any }
  >({
    endpoint: '/users/me/profile',
    method: 'PATCH',
    showErrorToast: true,
    showSuccessToast: true,
    mutationOptions: {
      onSuccess: (updatedUser) => {
        setUser(updatedUser);
        if (updatedUser.preferences?.theme) {
          const syncedTheme = updatedUser.preferences.theme as 'light' | 'dark';
          setTheme(syncedTheme);
          storageService.set(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE, syncedTheme);
          AsyncStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE, syncedTheme).catch(() => {});
        }
      },
    },
  });

  const { t } = useTranslation();
  const locale = useShopStore((s) => s.locale);
  const currentLang = getLocaleOption(locale);
  const [langOpen, setLangOpen] = useState(false);

  const onSubmit = (data: PreferencesFormValues) => {
    updatePreferences({
      preferences: {
        theme: data.theme,
        notification_enabled: data.notification_enabled,
        payment_method: data.payment_method,
        language: locale,
        timezone: data.timezone,
      },
    });
  };

  return (
    <ScreenContainer>
      <Header title="Preferences" showBackButton />
      <ScrollContainer className="py-4">
        {/* Theme Switch Row */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
            Dark Mode
          </Text>
          <View className="bg-card border border-border rounded-md px-4 h-16 flex-row justify-between items-center">
            <View className="flex-row items-center">
              <Ionicons
                name="moon-outline"
                size={20}
                color={isDark ? themeColors.gray[400] : themeColors.gray[600]}
              />
              <Text className="text-base text-foreground font-semibold ml-3">
                Enable Dark Mode
              </Text>
            </View>
            <Controller
              control={control}
              name="theme"
              render={({ field: { value } }) => (
                <Switch
                  value={value === 'dark'}
                  onValueChange={handleThemeToggle}
                  trackColor={{
                    false: isDark ? '#38383A' : '#EEEEEE',
                    true: themeColors.primary,
                  }}
                  thumbColor="#FFFFFF"
                />
              )}
            />
          </View>
        </View>

        {/* Default Payment Method Card */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
            Default Payment Method
          </Text>
          <Controller
            control={control}
            name="payment_method"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {POS_PAYMENT_METHODS.map((method) => {
                  const selected = value?.toLowerCase() === method.value;
                  return (
                    <TouchableOpacity
                      key={method.value}
                      activeOpacity={0.8}
                      onPress={() => onChange(method.value)}
                      className={`min-h-12 flex-row items-center rounded-xl border px-4 ${
                        selected ? 'bg-emerald-soft border-primary' : 'bg-card border-border'
                      }`}>
                      <Ionicons
                        name={method.icon}
                        size={18}
                        color={selected ? themeColors.primary : themeColors.mutedForeground}
                      />
                      <Text
                        variant={selected ? 'primary' : 'default'}
                        size="p2"
                        className="ml-2 font-semibold">
                        {method.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          />
        </View>

        {/* Push Notifications Toggle */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
            Push Notifications
          </Text>
          <View className="bg-card border border-border rounded-md px-4 h-16 flex-row justify-between items-center">
            <View className="flex-row items-center">
              <Ionicons
                name="notifications-outline"
                size={20}
                color={isDark ? themeColors.gray[400] : themeColors.gray[600]}
              />
              <Text className="text-base text-foreground font-semibold ml-3">
                Enable Notifications
              </Text>
            </View>
            <Controller
              control={control}
              name="notification_enabled"
              render={({ field: { value, onChange } }) => (
                <Switch
                  value={value}
                  onValueChange={onChange}
                  trackColor={{
                    false: isDark ? '#38383A' : '#EEEEEE',
                    true: themeColors.primary,
                  }}
                  thumbColor="#FFFFFF"
                />
              )}
            />
          </View>
        </View>

        {/* Live 3-Language Selector (Hinglish default, English, Hindi) */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
            {t('settings.languageTitle')}
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setLangOpen(true)}
            className="flex-row items-center justify-between bg-card border border-border rounded-md px-4 h-16">
            <View className="flex-row items-center flex-1 pr-3">
              <Ionicons name="language-outline" size={20} color={themeColors.primary} />
              <View className="ml-3 flex-1">
                <Text className="text-base text-foreground font-semibold">
                  {currentLang.nativeLabel}
                </Text>
                <Text size="c1" variant="muted" numberOfLines={1}>
                  {currentLang.preview}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={themeColors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {/* Read-only Timezone Info */}
        <View className="mb-5 opacity-60">
          <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
            Timezone (Read-Only)
          </Text>
          <View className="flex-row items-center justify-between bg-muted border border-border rounded-md px-4 h-16">
            <View className="flex-row items-center">
              <Ionicons name="time-outline" size={20} color={themeColors.gray[500]} />
              <Text className="text-base text-muted-foreground ml-3">
                Coordinated Universal Time (UTC)
              </Text>
            </View>
            <Ionicons name="lock-closed-outline" size={16} color={themeColors.gray[500]} />
          </View>
        </View>
      </ScrollContainer>

      {/* Fixed Bottom Action Area */}
      <ScreenFooter className="pt-4">
        <Button
          label="Save Preferences"
          onPress={handleSubmit(onSubmit)}
          loading={isUpdating}
          disabled={isUpdating}
          className="w-full"
        />
      </ScreenFooter>

      <LanguagePickerSheet visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScreenContainer>
  );
};
