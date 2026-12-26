import React, { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/primitives/toast';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import {
  changeAppLanguage,
  normalizeLocale,
  SUPPORTED_LOCALES,
  type AppLocale,
} from '@/core/i18n';
import { useTheme } from '@/core/hooks/useTheme';
import { useShopStore } from '@/core/store/shop.store';
import { cn } from '@/utils/cn';

interface LanguagePickerSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Global 3-language selector (Hinglish default, English, Hindi).
 * Persists offline immediately, re-renders UI live via i18next,
 * and syncs preference to backend DB (`PATCH /users/me/profile`).
 */
export const LanguagePickerSheet: React.FC<LanguagePickerSheetProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const locale = normalizeLocale(useShopStore((s) => s.locale));
  const [savingCode, setSavingCode] = useState<AppLocale | null>(null);

  const handleSelect = async (next: AppLocale) => {
    setSavingCode(next);
    try {
      await changeAppLanguage(next);
      const picked = SUPPORTED_LOCALES.find((l) => l.code === next);
      toast.success(picked ? `${picked.nativeLabel} selected` : 'Language updated');
      onClose();
    } finally {
      setSavingCode(null);
    }
  };

  return (
    <KeyboardSheet
      visible={visible}
      onClose={onClose}
      header={
        <View className="mb-4 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text size="s1" className="font-bold text-foreground">
              {t('settings.pickLanguage')}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {t('settings.pickLanguageSubtitle')}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={20} color={colors.foreground} />
          </Pressable>
        </View>
      }>
      <View className="gap-2.5 pb-1">
        {SUPPORTED_LOCALES.map((opt) => {
          const active = locale === opt.code;
          const busy = savingCode === opt.code;
          return (
            <Pressable
              key={opt.code}
              onPress={() => void handleSelect(opt.code)}
              disabled={savingCode !== null}
              className={cn(
                'flex-row items-center justify-between rounded-2xl border p-4 active:opacity-80',
                active ? 'border-primary bg-emerald-soft/60' : 'border-border bg-card'
              )}>
              <View className="min-w-0 flex-1 pr-3">
                <View className="flex-row items-center gap-2">
                  <Text size="p1" className="font-bold text-foreground">
                    {opt.nativeLabel}
                  </Text>
                  {opt.badge ? (
                    <View className="rounded-full bg-secondary px-2 py-0.5">
                      <Text size="c1" className="font-bold text-highlight">
                        {opt.badge}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text size="c1" variant="primary" className="mt-1 font-semibold">
                  {opt.preview}
                </Text>
                <Text size="c1" variant="muted" className="mt-0.5">
                  {opt.description}
                </Text>
              </View>

              {busy ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : active ? (
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              ) : (
                <View className="h-6 w-6 rounded-full border-2 border-border" />
              )}
            </Pressable>
          );
        })}
      </View>
    </KeyboardSheet>
  );
};
