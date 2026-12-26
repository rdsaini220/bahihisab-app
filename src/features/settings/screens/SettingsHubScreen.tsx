import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui/atoms/Text';
import { LanguagePickerSheet } from '@/components/ui/modals/LanguagePickerSheet';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { getLocaleOption } from '@/core/i18n';
import { useShopSession } from '@/core/providers/ShopProvider';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { ShopLogoAvatar } from '@/features/shop/components/ShopLogoAvatar';
import { AmbientLeafGradient } from '@/components/ui/decorations/AmbientLeafGradient';

type SettingsMenuTarget =
  | 'reports'
  | 'insights'
  | 'expenses'
  | 'sales_invoices'
  | 'estimates'
  | 'purchases'
  | 'notifications'
  | 'shop_profile'
  | 'team'
  | 'invoice_designer'
  | 'printer'
  | 'subscription'
  | 'alerts';

interface SettingsHubScreenProps {
  onNavigate: (route: SettingsMenuTarget) => void;
  onLogout: () => void;
}

const MENU_ITEMS: Array<{
  key: SettingsMenuTarget;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'reports', title: 'Reports & P&L', subtitle: 'Sales, waterfall profit, GST & chart', icon: 'stats-chart-outline' },
  { key: 'insights', title: 'Smart Insights & Aging', subtitle: 'Top items, slow stock & Udhar aging', icon: 'bulb-outline' },
  { key: 'expenses', title: 'Expenses & Galla Match', subtitle: 'Daily shop kharch & cash drawer close', icon: 'wallet-outline' },
  { key: 'sales_invoices', title: 'Sales Invoices (All Bills)', subtitle: 'All sell bills, date filter, QR & PDF', icon: 'documents-outline' },
  { key: 'estimates', title: 'Estimates & Returns', subtitle: 'Quotes, convert to bill & returns', icon: 'document-text-outline' },
  { key: 'purchases', title: 'Purchase History', subtitle: 'Supplier bills, dues & returns', icon: 'receipt-outline' },
  { key: 'notifications', title: 'Notifications Center', subtitle: 'Udhar due, stock & system alerts', icon: 'notifications-outline' },
  { key: 'shop_profile', title: 'Shop Profile & UPI', subtitle: 'Name, GSTIN, UPI ID & vertical', icon: 'storefront-outline' },
  { key: 'team', title: 'Team & Roles', subtitle: 'Add cashiers & manage permissions', icon: 'people-outline' },
  { key: 'invoice_designer', title: 'Invoice Designer', subtitle: '58mm / 80mm / A4 / Minimal', icon: 'color-palette-outline' },
  { key: 'printer', title: 'Bluetooth Thermal Printer', subtitle: 'Pair & test ESC/POS printer', icon: 'print-outline' },
  { key: 'subscription', title: 'Subscription & Plan', subtitle: 'Upgrade & manage monthly limits', icon: 'card-outline' },
  { key: 'alerts', title: 'Stock Alerts', subtitle: 'Expiring soon & low stock rules', icon: 'warning-outline' },
];

export const SettingsHubScreen: React.FC<SettingsHubScreenProps> = ({
  onNavigate,
  onLogout,
}) => {
  const { colors, isDark, setTheme } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const role = useShopStore((s) => s.activeShopRole);
  const { t } = useTranslation();
  const locale = useShopStore((s) => s.locale);
  const currentLang = getLocaleOption(locale);
  const [langOpen, setLangOpen] = useState(false);
  const { openSwitcher, quota } = useShopSession();
  const quotaText = quota
    ? `${quota.shops_owned_count}/${quota.max_shops_limit ?? '∞'} shops`
    : null;

  return (
    <ScreenContainer>
      <Header title={t('settings.title')} showBackButton={false} />

      <ScrollView contentContainerStyle={tabScrollStyle}>
        <AppContainer className="gap-4 pt-4">
          {/* Active Shop Card with unified BahiPen gradient wash + subtle leaf artwork */}
          <Pressable
            onPress={openSwitcher}
            className="relative flex-row items-center gap-3 overflow-hidden rounded-2xl border border-border/60 bg-card p-4 active:opacity-80">
            <AmbientLeafGradient variant="card" />
            <ShopLogoAvatar name={activeShop?.name ?? BRAND_CONFIG.name} logoUrl={activeShop?.logo_url} size={48} />
            <View className="min-w-0 flex-1">
              <View className="flex-row items-center gap-1">
                <Text size="s2" numberOfLines={1} className="shrink font-bold text-foreground">
                  {activeShop?.name ?? BRAND_CONFIG.name}
                </Text>
                <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
              </View>
              <Text size="c1" variant="muted" className="mt-0.5 capitalize">
                {activeShop?.business_type ?? 'general'} • {role ?? 'owner'}{quotaText ? ` • ${quotaText}` : ''}
              </Text>
            </View>
            <Pressable
              onPress={() => onNavigate('shop_profile')}
              hitSlop={6}
              className="rounded-full bg-emerald-soft px-3 py-1.5 active:opacity-70">
              <Text size="c1" variant="primary" className="font-bold">
                {t('common.edit')}
              </Text>
            </Pressable>
          </Pressable>

          {/* Menu List */}
          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            {MENU_ITEMS.map((item, idx) => (
              <Pressable
                key={item.key}
                onPress={() => onNavigate(item.key)}
                className={`min-h-14 flex-row items-center gap-3 px-4 py-3 active:opacity-70 ${idx > 0 ? 'border-t border-border/50' : ''}`}>
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                  <Ionicons name={item.icon} size={18} color={colors.primary} />
                </View>
                <View className="flex-1">
                  <Text size="p2" className="font-semibold text-foreground">
                    {t(`settings.menu.${item.key}.title`, { defaultValue: item.title })}
                  </Text>
                  <Text size="c1" variant="muted">
                    {t(`settings.menu.${item.key}.subtitle`, { defaultValue: item.subtitle })}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
              </Pressable>
            ))}

            {/* 3-Language Picker (Hinglish default / English / Hindi) */}
            <Pressable
              onPress={() => setLangOpen(true)}
              className="min-h-14 flex-row items-center gap-3 border-t border-border/50 px-4 py-3 active:opacity-70">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                <Ionicons name="language-outline" size={18} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text size="p2" className="font-semibold text-foreground">
                  {t('settings.languageTitle')}
                </Text>
                <Text size="c1" variant="muted" numberOfLines={1}>
                  {t('settings.languageSubtitle', {
                    name: currentLang.nativeLabel,
                    preview: currentLang.preview,
                  })}
                </Text>
              </View>
              <Text size="l1" variant="primary" className="font-bold">
                {currentLang.nativeLabel}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </Pressable>

            {/* 1-Tap Dark Mode Theme Switch */}
            <Pressable
              onPress={() => setTheme(isDark ? 'light' : 'dark')}
              className="min-h-14 flex-row items-center gap-3 border-t border-border/50 px-4 py-3 active:opacity-70">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                <Ionicons
                  name={isDark ? 'moon' : 'moon-outline'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View className="flex-1">
                <Text size="p2" className="font-semibold text-foreground">
                  {t('settings.darkModeTitle')}
                </Text>
                <Text size="c1" variant="muted" numberOfLines={1}>
                  {isDark ? t('settings.darkModeOn') : t('settings.darkModeOff')}
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={(next) => setTheme(next ? 'dark' : 'light')}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </Pressable>
          </View>

          {/* Future Integration Teaser */}
          <View className="rounded-2xl border border-primary/30 bg-emerald-soft p-4">
            <View className="flex-row items-center justify-between">
              <Text size="p2" className="font-bold text-foreground">
                Link with {BRAND_CONFIG.futureIntegrationName}
              </Text>
              <View className="rounded-full bg-card px-2.5 py-0.5">
                <Text size="c1" variant="primary" className="font-bold">
                  {t('settings.comingSoon')}
                </Text>
              </View>
            </View>
            <Text size="c1" variant="muted" className="mt-1">
              Auto-sync shop bills and stock losses into your personal ledger.
            </Text>
          </View>

          {/* Logout */}
          <Pressable
            onPress={onLogout}
            className="min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-error/30 bg-error-soft px-4 active:opacity-70">
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            <Text size="p2" variant="error" className="font-bold">
              {t('settings.signOut')}
            </Text>
          </Pressable>
        </AppContainer>
      </ScrollView>

      <LanguagePickerSheet visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScreenContainer>
  );
};
