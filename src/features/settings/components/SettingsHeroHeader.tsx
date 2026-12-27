import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AmbientLeafGradient } from '@/components/ui/decorations/AmbientLeafGradient';
import { Text } from '@/components/ui/atoms/Text';
import { PERMISSIONS, formatShopRoleLabel, useCan } from '@/core/authorization';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useTheme } from '@/core/hooks/useTheme';
import { ShopLogoAvatar } from '@/features/shop/components/ShopLogoAvatar';
import type { Shop, ShopQuotaSummary, ShopRole } from '@/types/pos';

interface SettingsHeroHeaderProps {
  activeShop: Shop | null;
  role: ShopRole | null;
  quota: ShopQuotaSummary | null;
  onSwitchShop: () => void;
  onEditShop: () => void;
  onOpenPlan: () => void;
}

/**
 * BahiPen-inspired full-bleed botanical hero header for the More / Settings tab.
 * Shows active shop logo, name, role, phone, and two translucent plan/status pills.
 */
export const SettingsHeroHeader: React.FC<SettingsHeroHeaderProps> = memo(
  ({ activeShop, role, quota, onSwitchShop, onEditShop, onOpenPlan }) => {
    const { colors, isDark } = useTheme();
    const { t } = useTranslation();
    const canManageSettings = useCan(PERMISSIONS.MANAGE_SETTINGS);

    const shopName = activeShop?.name ?? BRAND_CONFIG.name;
    const categoryLabel = activeShop?.business_type ?? 'general';
    const roleLabel = formatShopRoleLabel(role);
    const contactLine = activeShop?.phone || activeShop?.email || null;

    const planCode = (quota?.effective_plan_code || 'free').toUpperCase();
    const shopsBadge = quota
      ? t('settings.shopsBadge', {
        count: quota.shops_owned_count,
        limit: quota.max_shops_limit ?? '∞',
        defaultValue: `${quota.shops_owned_count}/${quota.max_shops_limit ?? '∞'} SHOPS`,
      })
      : t('settings.activeStatus', { defaultValue: 'ACTIVE' });

    const pillStyle = {
      backgroundColor: isDark ? 'rgba(17, 20, 22, 0.72)' : 'rgba(255, 255, 255, 0.78)',
      borderColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(17, 24, 39, 0.06)',
    };

    return (
      <View
        style={{ minHeight: 200 }}
        className="relative w-full justify-end overflow-hidden px-5 pb-6 pt-10">
        <AmbientLeafGradient variant="hero" />

        {/* Top row: Shop Avatar + Shop Info + Edit action */}
        <View className="flex-row items-center">
          <Pressable
            onPress={onSwitchShop}
            hitSlop={6}
            className="mr-4 overflow-hidden rounded-2xl active:opacity-80">
            <ShopLogoAvatar name={shopName} logoUrl={activeShop?.logo_url} size={62} />
          </Pressable>

          <Pressable onPress={onSwitchShop} className="min-w-0 flex-1 pr-2 active:opacity-80">
            <View className="flex-row items-center gap-1">
              <Text
                size="s1"
                numberOfLines={1}
                className="shrink font-extrabold tracking-tight text-foreground">
                {shopName}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
            </View>

            <View className="mt-1 flex-row items-center gap-1.5">
              <Text size="c1" variant="muted" className="capitalize">
                {categoryLabel} • {roleLabel}
              </Text>
              <Ionicons name="checkmark-circle" size={13} color={colors.primary} />
            </View>

            {contactLine ? (
              <Text
                size="c1"
                variant="muted"
                numberOfLines={1}
                className="mt-0.5"
                style={{ fontVariant: ['tabular-nums'] }}>
                {contactLine}
              </Text>
            ) : null}
          </Pressable>

          {canManageSettings ? (
            <Pressable
              onPress={onEditShop}
              hitSlop={8}
              style={{
                backgroundColor: isDark ? 'rgba(17, 20, 22, 0.85)' : 'rgba(255, 255, 255, 0.90)',
                borderColor: pillStyle.borderColor,
              }}
              className="shrink-0 rounded-full border px-3.5 py-1.5 active:opacity-75">
              <Text size="c1" variant="primary" className="font-bold">
                {t('common.edit')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Bottom row: Plan/Quota pills for owners; Role/Switch pills for staff */}
        <View className="mt-6 flex-row gap-3">
          {canManageSettings ? (
            <>
              <Pressable
                onPress={onOpenPlan}
                style={pillStyle}
                className="min-h-12 flex-1 flex-row items-center justify-center rounded-2xl border px-3 py-3 active:opacity-80">
                <View
                  className="mr-2 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
                <Text
                  size="c1"
                  numberOfLines={1}
                  className="font-extrabold uppercase tracking-wider text-foreground">
                  {t('settings.planBadge', { plan: planCode, defaultValue: `${planCode} PLAN` })}
                </Text>
              </Pressable>

              <Pressable
                onPress={onSwitchShop}
                style={pillStyle}
                className="min-h-12 flex-1 items-center justify-center rounded-2xl border px-3 py-3 active:opacity-80">
                <Text
                  size="c1"
                  numberOfLines={1}
                  variant="primary"
                  className="font-extrabold uppercase tracking-wider">
                  {shopsBadge}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View
                style={pillStyle}
                className="min-h-12 flex-1 flex-row items-center justify-center rounded-2xl border px-3 py-3">
                <View
                  className="mr-2 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
                <Text
                  size="c1"
                  numberOfLines={1}
                  className="font-extrabold uppercase tracking-wider text-foreground">
                  {roleLabel}
                </Text>
              </View>

              <Pressable
                onPress={onSwitchShop}
                style={pillStyle}
                className="min-h-12 flex-1 items-center justify-center rounded-2xl border px-3 py-3 active:opacity-80">
                <Text
                  size="c1"
                  numberOfLines={1}
                  variant="primary"
                  className="font-extrabold uppercase tracking-wider">
                  {t('settings.switchShop', { defaultValue: 'Switch Shop' })}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  }
);

SettingsHeroHeader.displayName = 'SettingsHeroHeader';
