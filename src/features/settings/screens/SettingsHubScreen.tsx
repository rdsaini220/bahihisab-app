import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { LanguagePickerSheet } from '@/components/ui/modals/LanguagePickerSheet';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { PERMISSIONS, checkShopPermission } from '@/core/authorization';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useInventoryMode } from '@/core/hooks/useInventoryMode';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { getLocaleOption } from '@/core/i18n';
import { useShopSession } from '@/core/providers/ShopProvider';
import { useShopStore } from '@/core/store/shop.store';
import { getAppVersion, getBuildVersion } from '@/features/app-update/utils/appVersion';
import { SettingsHeroHeader } from '../components/SettingsHeroHeader';
import { SettingsMenuGroup, type SettingsMenuItem } from '../components/SettingsMenuGroup';

export type SettingsMenuTarget =
  | 'reports'
  | 'analytics'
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
  | 'alerts'
  | 'audit_logs'
  | 'help_center'
  | 'about'
  | 'privacy_policy'
  | 'terms'
  | 'grievance'
  | 'export_data'
  | 'delete_account';

interface SettingsHubScreenProps {
  onNavigate: (route: SettingsMenuTarget) => void;
  onLogout: () => void;
}

export const SettingsHubScreen: React.FC<SettingsHubScreenProps> = ({
  onNavigate,
  onLogout,
}) => {
  const { colors, isDark, setTheme } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const { confirm } = useAppDialog();
  const { t } = useTranslation();

  const activeShop = useShopStore((s) => s.activeShop);
  const role = useShopStore((s) => s.activeShopRole);
  const permissions = useShopStore((s) => s.permissions);
  const locale = useShopStore((s) => s.locale);
  const { isBillingOnly } = useInventoryMode();
  const currentLang = getLocaleOption(locale);
  const [langOpen, setLangOpen] = useState(false);
  const { openSwitcher, quota } = useShopSession();

  const handleLogoutPress = useCallback(() => {
    confirm({
      title: t('settings.logoutConfirmTitle', { defaultValue: 'Log Out' }),
      description: t('settings.logoutConfirmDesc', {
        name: BRAND_CONFIG.name,
        defaultValue: `Are you sure you want to log out of ${BRAND_CONFIG.name}?`,
      }),
      confirmLabel: t('settings.signOut', { defaultValue: 'Log Out' }),
      cancelLabel: t('common.cancel', { defaultValue: 'Cancel' }),
      destructive: true,
      onConfirm: onLogout,
    });
  }, [confirm, onLogout, t]);

  const businessItems = useMemo<SettingsMenuItem[]>(() => {
    const can = (p: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]) =>
      checkShopPermission(role, permissions, p);
    const items: SettingsMenuItem[] = [
      ...(can(PERMISSIONS.VIEW_REPORTS)
        ? [
            {
              key: 'reports',
              label: t('settings.menu.reports.title'),
              subLabel: t('settings.menu.reports.subtitle'),
              icon: 'stats-chart-outline' as const,
              onPress: () => onNavigate('reports'),
            },
            {
              key: 'analytics',
              label: t('settings.menu.analytics.title'),
              subLabel: t('settings.menu.analytics.subtitle'),
              icon: 'analytics-outline' as const,
              onPress: () => onNavigate('analytics'),
            },
            {
              key: 'insights',
              label: t('settings.menu.insights.title'),
              subLabel: t('settings.menu.insights.subtitle'),
              icon: 'bulb-outline' as const,
              onPress: () => onNavigate('insights'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.VIEW_REPORTS) ||
      can(PERMISSIONS.CREATE_BILL) ||
      can(PERMISSIONS.LOG_WASTE)
        ? [
            {
              key: 'expenses',
              label: t('settings.menu.expenses.title'),
              subLabel: t('settings.menu.expenses.subtitle'),
              icon: 'wallet-outline' as const,
              onPress: () => onNavigate('expenses'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.CREATE_BILL)
        ? [
            {
              key: 'sales_invoices',
              label: t('settings.menu.sales_invoices.title'),
              subLabel: t('settings.menu.sales_invoices.subtitle'),
              icon: 'documents-outline' as const,
              onPress: () => onNavigate('sales_invoices'),
            },
            {
              key: 'estimates',
              label: t('settings.menu.estimates.title'),
              subLabel: t('settings.menu.estimates.subtitle'),
              icon: 'document-text-outline' as const,
              onPress: () => onNavigate('estimates'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.VIEW_STOCK) && !isBillingOnly
        ? [
            {
              key: 'purchases',
              label: t('settings.menu.purchases.title'),
              subLabel: t('settings.menu.purchases.subtitle'),
              icon: 'receipt-outline' as const,
              onPress: () => onNavigate('purchases'),
            },
            {
              key: 'alerts',
              label: t('settings.menu.alerts.title'),
              subLabel: t('settings.menu.alerts.subtitle'),
              icon: 'warning-outline' as const,
              onPress: () => onNavigate('alerts'),
            },
          ]
        : []),
    ];
    return items;
  }, [isBillingOnly, onNavigate, permissions, role, t]);

  const shopItems = useMemo<SettingsMenuItem[]>(() => {
    const can = (p: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]) =>
      checkShopPermission(role, permissions, p);
    const items: SettingsMenuItem[] = [
      ...(can(PERMISSIONS.MANAGE_SETTINGS)
        ? [
            {
              key: 'shop_profile',
              label: t('settings.menu.shop_profile.title'),
              subLabel: t('settings.menu.shop_profile.subtitle'),
              icon: 'storefront-outline' as const,
              onPress: () => onNavigate('shop_profile'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.MANAGE_TEAM)
        ? [
            {
              key: 'team',
              label: t('settings.menu.team.title'),
              subLabel: t('settings.menu.team.subtitle'),
              icon: 'people-outline' as const,
              onPress: () => onNavigate('team'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.MANAGE_SETTINGS)
        ? [
            {
              key: 'invoice_designer',
              label: t('settings.menu.invoice_designer.title'),
              subLabel: t('settings.menu.invoice_designer.subtitle'),
              icon: 'color-palette-outline' as const,
              onPress: () => onNavigate('invoice_designer'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.CREATE_BILL)
        ? [
            {
              key: 'printer',
              label: t('settings.menu.printer.title'),
              subLabel: t('settings.menu.printer.subtitle'),
              icon: 'print-outline' as const,
              onPress: () => onNavigate('printer'),
            },
          ]
        : []),
      ...(can(PERMISSIONS.MANAGE_SETTINGS)
        ? [
            {
              key: 'subscription',
              label: t('settings.menu.subscription.title'),
              subLabel: t('settings.menu.subscription.subtitle'),
              icon: 'card-outline' as const,
              onPress: () => onNavigate('subscription'),
            },
            {
              key: 'audit_logs',
              label: t('settings.menu.audit_logs.title'),
              subLabel: t('settings.menu.audit_logs.subtitle'),
              icon: 'time-outline' as const,
              onPress: () => onNavigate('audit_logs'),
            },
          ]
        : []),
    ];
    return items;
  }, [onNavigate, permissions, role, t]);

  const preferenceItems = useMemo<SettingsMenuItem[]>(
    () => [
      {
        key: 'language',
        label: t('settings.languageTitle'),
        subLabel: t('settings.languageSubtitle'),
        icon: 'language-outline',
        onPress: () => setLangOpen(true),
        trailing: (
          <View className="flex-row items-center gap-1">
            <Text size="l1" variant="primary" className="font-bold">
              {currentLang.nativeLabel}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
          </View>
        ),
      },
      {
        key: 'dark_mode',
        label: t('settings.darkModeTitle'),
        subLabel: isDark ? t('settings.darkModeOn') : t('settings.darkModeOff'),
        icon: isDark ? 'moon-outline' : 'sunny-outline',
        onPress: () => setTheme(isDark ? 'light' : 'dark'),
        trailing: (
          <Switch
            value={isDark}
            onValueChange={(next) => setTheme(next ? 'dark' : 'light')}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        ),
      },
      {
        key: 'notifications',
        label: t('settings.menu.notifications.title'),
        subLabel: t('settings.menu.notifications.subtitle'),
        icon: 'notifications-outline',
        onPress: () => onNavigate('notifications'),
      },
    ],
    [colors.border, colors.mutedForeground, colors.primary, colors.white, currentLang, isDark, onNavigate, setTheme, t]
  );

  const supportItems = useMemo<SettingsMenuItem[]>(
    () => [
      {
        key: 'help_center',
        label: t('settings.menu.help_center.title'),
        subLabel: t('settings.menu.help_center.subtitle'),
        icon: 'help-circle-outline',
        onPress: () => onNavigate('help_center'),
      },
      {
        key: 'about',
        label: t('settings.menu.about.title', { name: BRAND_CONFIG.name }),
        subLabel: t('settings.menu.about.subtitle'),
        icon: 'information-circle-outline',
        onPress: () => onNavigate('about'),
      },
      {
        key: 'privacy_policy',
        label: t('settings.menu.privacy_policy.title'),
        subLabel: t('settings.menu.privacy_policy.subtitle'),
        icon: 'shield-outline',
        onPress: () => onNavigate('privacy_policy'),
      },
      {
        key: 'terms',
        label: t('settings.menu.terms.title'),
        subLabel: t('settings.menu.terms.subtitle'),
        icon: 'document-text-outline',
        onPress: () => onNavigate('terms'),
      },
      {
        key: 'grievance',
        label: t('settings.menu.grievance.title'),
        subLabel: t('settings.menu.grievance.subtitle'),
        icon: 'shield-checkmark-outline',
        onPress: () => onNavigate('grievance'),
      },
      {
        key: 'export_data',
        label: t('settings.menu.export_data.title'),
        subLabel: t('settings.menu.export_data.subtitle'),
        icon: 'cloud-download-outline',
        onPress: () => onNavigate('export_data'),
      },
      {
        key: 'delete_account',
        label: t('settings.menu.delete_account.title'),
        subLabel: t('settings.menu.delete_account.subtitle'),
        icon: 'trash-outline',
        onPress: () => onNavigate('delete_account'),
      },
    ],
    [onNavigate, t]
  );

  return (
    <ScreenContainer>
      <Header
        title={t('settings.title')}
        showBackButton={false}
        className="border-0 bg-card"
        rightActions={
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setLangOpen(true)}
              hitSlop={8}
              accessibilityLabel={t('settings.menu.language.title', { defaultValue: 'App Language' })}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75">
              <Ionicons
                name="language-outline"
                size={18}
                color={isDark ? colors.dark.foreground : colors.secondary}
              />
            </Pressable>
            <Pressable
              onPress={() => setTheme(isDark ? 'light' : 'dark')}
              hitSlop={8}
              accessibilityLabel={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75">
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={isDark ? colors.highlight : colors.secondary}
              />
            </Pressable>
          </View>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[tabScrollStyle, { paddingHorizontal: 0 }]}>
        <SettingsHeroHeader
          activeShop={activeShop}
          role={role}
          quota={quota}
          onSwitchShop={openSwitcher}
          onEditShop={() => onNavigate('shop_profile')}
          onOpenPlan={() => onNavigate('subscription')}
        />

        <AppContainer className="pt-5">
          <SettingsMenuGroup
            title={t('settings.groups.business', { defaultValue: 'Business & Reports' })}
            items={businessItems}
          />
          <SettingsMenuGroup
            title={t('settings.groups.shop', { defaultValue: 'Shop & Billing' })}
            items={shopItems}
          />
          <SettingsMenuGroup
            title={t('settings.groups.preferences', { defaultValue: 'Preferences' })}
            items={preferenceItems}
          />
          <SettingsMenuGroup
            title={t('settings.groups.support', { defaultValue: 'Support & About' })}
            items={supportItems}
          />

          {/* Compact Future Integration Teaser */}
          <View className="mb-5 rounded-2xl border border-primary/25 bg-emerald-soft p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text size="p2" className="flex-1 font-bold text-foreground">
                Link with {BRAND_CONFIG.futureIntegrationName}
              </Text>
              <View className="rounded-full bg-card px-2.5 py-0.5">
                <Text size="c1" variant="primary" className="font-bold">
                  {t('settings.comingSoon')}
                </Text>
              </View>
            </View>
            <Text size="c1" variant="muted" className="mt-1">
              {t('settings.futureLinkDesc', {
                defaultValue: 'Auto-sync shop bills and stock losses into your personal ledger.',
              })}
            </Text>
          </View>

          {/* BahiPen-style Outlined Pill Log Out Button */}
          <View className="items-center pb-2">
            <Button
              variant="outline"
              label={t('settings.signOut')}
              onPress={handleLogoutPress}
              icon={<Ionicons name="log-out-outline" size={20} color={colors.error} />}
              className="w-full rounded-full border-error/60 active:bg-error/15"
              labelClassName="text-error"
            />
          </View>

          <View className="pointer-events-none w-full items-center py-3">
            <Text
              variant="muted"
              size="l1"
              className="font-medium uppercase tracking-widest opacity-60">
              {getAppVersion()} • Build {getBuildVersion()}
            </Text>
          </View>
        </AppContainer>
      </ScrollView>

      <LanguagePickerSheet visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScreenContainer>
  );
};
