import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { AmbientLeafGradient } from '@/components/ui/decorations/AmbientLeafGradient';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { useUpgradePromptStore } from '@/core/store/upgradePrompt.store';
import { cn } from '@/utils/cn';

const UPGRADE_BENEFITS = [
  'Add more staff roles & manage team permissions',
  'Create more shops under one account',
  'Unlock higher billing, OCR & Smart QR limits',
];

/**
 * Global Upgrade Plan modal triggered whenever any API returns UPGRADE_REQUIRED / quota limits.
 * Renders cleanly above bottom sheets & modals and routes straight to Subscription & Plan.
 */
export const UpgradePlanModal: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const visible = useUpgradePromptStore((s) => s.visible);
  const message = useUpgradePromptStore((s) => s.message);
  const close = useUpgradePromptStore((s) => s.close);

  const handleBuyPlan = () => {
    close();
    router.push(routes.settings.subscription);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}>
      <View
        className="flex-1 items-center justify-center p-5"
        style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.82)' : 'rgba(0,0,0,0.6)' }}>
        <View
          className={cn(
            'w-full max-w-sm overflow-hidden rounded-3xl bg-card',
            isDark && 'border border-border/70'
          )}>
          {/* Deep-forest hero header matching Home brand language */}
          <View className="relative overflow-hidden bg-secondary px-5 pb-5 pt-6">
            <AmbientLeafGradient variant="forest" />
            <Pressable
              onPress={close}
              hitSlop={8}
              accessibilityLabel="Close upgrade modal"
              className="absolute right-4 top-4 h-8 w-8 items-center justify-center rounded-full bg-white/15 active:opacity-75">
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </Pressable>

            <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-highlight">
              <Ionicons name="sparkles" size={24} color={colors.secondary} />
            </View>
            <Text size="h3" className="font-bold text-white">
              {t('upgrade.title')}
            </Text>
            <Text size="p2" className="mt-1.5 leading-5 text-white/80">
              {message}
            </Text>
          </View>

          <View className="gap-4 p-5">
            <View className="gap-2.5">
              {UPGRADE_BENEFITS.map((item) => (
                <View key={item} className="flex-row items-start gap-2.5">
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                  <Text size="c1" className="flex-1 leading-5 text-foreground">
                    {item}
                  </Text>
                </View>
              ))}
            </View>

            <View className="gap-2 pt-1">
              <Pressable
                onPress={handleBuyPlan}
                className="min-h-13 flex-row items-center justify-center gap-2 rounded-full bg-highlight px-5 active:opacity-85">
                <Text size="p2" className="font-bold text-secondary">
                  {t('upgrade.cta')}
                </Text>
                <Ionicons name="arrow-forward" size={17} color={colors.secondary} />
              </Pressable>
              <Button variant="outline" label={t('common.maybeLater')} onPress={close} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};
