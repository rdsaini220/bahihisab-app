import React, { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AlertDialog } from '@/components/primitives/alert-dialog';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { SharedGateProps } from '../types/permission';

interface UnauthorizedWrapperProps extends SharedGateProps {
  children: React.ReactNode;
}

export const UnauthorizedWrapper: React.FC<UnauthorizedWrapperProps> = ({
  fallbackMode = 'hide',
  fallbackTitle,
  fallbackMessage,
  fallbackRoute,
  fallback = null,
  children,
}) => {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [isAlertVisible, setIsAlertVisible] = useState(false);

  const handlePress = useCallback(() => {
    if (fallbackRoute) {
      router.push(fallbackRoute as Href);
      return;
    }
    setIsAlertVisible(true);
  }, [fallbackRoute, router]);

  const closeAlert = useCallback(() => setIsAlertVisible(false), []);

  if (fallbackMode === 'hide') {
    return <>{fallback}</>;
  }

  const dialogTitle =
    fallbackTitle ??
    (fallbackMode === 'paywall'
      ? t('authorization.proFeature')
      : t('authorization.defaultTitle'));
  const dialogMessage = fallbackMessage ?? t('authorization.defaultMessage');

  return (
    <>
      <Pressable onPress={handlePress} className="relative overflow-hidden">
        <View pointerEvents="none" className="opacity-45">
          {children}
        </View>

        {fallbackMode === 'locked' ? (
          <View className="absolute inset-0 items-center justify-center">
            <View
              style={{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }}
              className="rounded-full p-2.5">
              <Ionicons name="lock-closed" size={18} color={colors.mutedForeground} />
            </View>
          </View>
        ) : null}

        {fallbackMode === 'paywall' ? (
          <View className="absolute inset-0 items-center justify-center">
            <View className="flex-row items-center gap-1 rounded-full bg-secondary px-3 py-1">
              <Ionicons name="star" size={12} color={colors.highlight} />
              <Text size="c1" className="font-bold tracking-wider text-highlight">
                PRO
              </Text>
            </View>
          </View>
        ) : null}
      </Pressable>

      <AlertDialog
        visible={isAlertVisible}
        onClose={closeAlert}
        title={dialogTitle}
        description={dialogMessage}
        confirmLabel={t('authorization.okay')}
        onConfirm={closeAlert}
      />
    </>
  );
};
