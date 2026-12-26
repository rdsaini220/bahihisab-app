import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { PersonalExportFormat, useExportUserData } from '../hooks/useExportUserData';

const EXPORT_ITEMS: Array<{
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
}> = [
  {
    icon: 'person-outline',
    title: 'Profile & Account',
    subtitle: 'Full name, mobile number, email, plan, and verification status.',
  },
  {
    icon: 'storefront-outline',
    title: 'Shops & Roles',
    subtitle: 'All shops linked to your account, your role, and join dates.',
  },
  {
    icon: 'options-outline',
    title: 'App Preferences',
    subtitle: 'Selected language, theme, timezone, and notification settings.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Consents & Privacy Logs',
    subtitle: 'Granted DPDP consents, policy version, and timestamps.',
  },
];

const FORMAT_OPTIONS: Array<{
  key: PersonalExportFormat;
  title: string;
  subtitle: string;
  meta: string;
}> = [
  {
    key: 'json',
    title: 'JSON Archive',
    subtitle: 'Full structured DPDP backup',
    meta: 'UTF-8 • .json',
  },
  {
    key: 'csv',
    title: 'CSV Sheet',
    subtitle: 'Open in Excel or Google Sheets',
    meta: 'UTF-8 • .csv',
  },
];

export const ExportDataScreen: React.FC = () => {
  const { colors } = useTheme();
  const [selectedFormat, setSelectedFormat] = useState<PersonalExportFormat>('json');
  const { exportData, isExporting } = useExportUserData();

  return (
    <ScreenContainer>
      <Header title="Export My Data" showBackButton />

      <ScrollContainer showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        {/* Clean Open-Canvas Hero */}
        <View className="items-center px-2 pb-4 pt-2">
          <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-soft">
            <Ionicons name="cloud-download-outline" size={26} color={colors.primary} />
          </View>
          <Text size="s1" className="text-center font-extrabold tracking-tight text-foreground">
            Export your data
          </Text>
          <Text size="p2" variant="muted" className="mt-1 max-w-xs text-center leading-5">
            Download a portable copy of your account and shop details under the DPDP Act, 2023.
          </Text>
          <View className="mt-2.5 flex-row items-center rounded-full border border-border/50 bg-muted/45 px-3 py-1">
            <View
              className="mr-1.5 h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: colors.primary }}
            />
            <Text size="c1" variant="muted" className="font-bold uppercase tracking-wider">
              Section 11 Compliant
            </Text>
          </View>
        </View>

        {/* Format Picker — right above the fold */}
        <View className="mb-5">
          <Text
            variant="muted"
            size="l2"
            className="mb-2.5 ml-1 text-xs font-bold uppercase tracking-wider">
            Choose Format
          </Text>
          <View className="flex-row gap-3">
            {FORMAT_OPTIONS.map((opt) => {
              const active = selectedFormat === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setSelectedFormat(opt.key)}
                  disabled={isExporting}
                  className={cn(
                    'flex-1 rounded-2xl border p-3.5 active:opacity-80',
                    active
                      ? 'border-primary bg-emerald-soft'
                      : 'border-border/60 bg-card'
                  )}>
                  <View className="mb-1.5 flex-row items-center justify-between gap-2">
                    <Text
                      size="p2"
                      className={cn('font-extrabold', active ? 'text-primary' : 'text-foreground')}>
                      {opt.title}
                    </Text>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={18}
                      color={active ? colors.primary : colors.mutedForeground}
                    />
                  </View>
                  <Text size="c1" variant="muted" className="leading-4">
                    {opt.subtitle}
                  </Text>
                  <Text
                    size="c1"
                    className={cn('mt-2 font-bold', active ? 'text-primary' : 'text-muted-foreground')}>
                    {opt.meta}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Open-Canvas Included Data List */}
        <View className="mb-2">
          <Text
            variant="muted"
            size="l2"
            className="mb-2.5 ml-1 text-xs font-bold uppercase tracking-wider">
            Included in Your Export
          </Text>
          <View className="gap-3">
            {EXPORT_ITEMS.map((item) => (
              <View key={item.title} className="flex-row items-center gap-3.5 py-0.5">
                <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/45">
                  <Ionicons name={item.icon} size={20} color={colors.foreground} />
                </View>
                <View className="min-w-0 flex-1">
                  <Text size="p2" className="font-bold text-foreground">
                    {item.title}
                  </Text>
                  <Text size="c1" variant="muted" className="mt-0.5 leading-4">
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Subtle Delivery Footnote */}
        <View className="mt-4 flex-row items-center justify-center gap-1.5 px-2">
          <Ionicons name="lock-closed-outline" size={14} color={colors.mutedForeground} />
          <Text size="c1" variant="muted" className="text-center">
            Generated securely • Direct save & share on your device
          </Text>
        </View>
      </ScrollContainer>

      <ScreenFooter>
        <Button
          variant="primary"
          label={
            isExporting
              ? 'Generating Export...'
              : selectedFormat === 'csv'
                ? 'Download CSV Sheet'
                : 'Download JSON Archive'
          }
          icon={<Ionicons name="download-outline" size={20} color={colors.white} />}
          onPress={() => void exportData(selectedFormat)}
          loading={isExporting}
          disabled={isExporting}
          className="w-full rounded-full"
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
