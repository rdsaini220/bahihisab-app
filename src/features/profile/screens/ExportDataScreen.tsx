import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { Header } from '@/components/ui/organisms/Header';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { useTheme } from '@/core/hooks/useTheme';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { cn } from '@/utils/cn';
import { SimpleCard } from '../components/SimpleCard';
import { PersonalExportFormat, useExportUserData } from '../hooks/useExportUserData';

const EXPORT_CATEGORIES = [
  {
    icon: 'person-circle-outline' as const,
    title: 'Profile & Account Details',
    desc: 'Full name, email, mobile number, ISO country, and account verification status.',
  },
  {
    icon: 'people-outline' as const,
    title: 'Group Memberships',
    desc: 'All shared expense spaces, your role, and group join timestamps.',
  },
  {
    icon: 'wallet-outline' as const,
    title: 'Balances & Ledgers',
    desc: 'Current net receivables and payables across all connected friends.',
  },
  {
    icon: 'receipt-outline' as const,
    title: 'Expense & Split Records',
    desc: 'Itemized expense shares, owed amounts, and historical transaction IDs.',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Consents & Privacy Logs',
    desc: 'Granted statutory DPDP consents, policy version, and grant timestamps.',
  },
];

export const ExportDataScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const foreground = isDark ? colors.white : colors.dark[1];
  const [selectedFormat, setSelectedFormat] = useState<PersonalExportFormat>('json');
  const { exportData, isExporting } = useExportUserData();

  return (
    <ScreenContainer>
      <Header title="Export My Data" showBackButton />

      <ScrollContainer className="py-4">
        {/* Hero Header Card */}
        <SimpleCard variant="primary" className="items-center">
          <View className="bg-primary/10 border-primary/20 mb-3 h-11 w-11 items-center justify-center rounded-sm border">
            <Ionicons name="cloud-download-outline" size={22} color={colors.primary} />
          </View>
          <Text size="s2" className="text-foreground mb-1 text-center font-bold">
            Data Portability Archive
          </Text>
          <Text size="p2" variant="muted" className="max-w-[300px] text-center leading-relaxed">
            Download a portable, machine-readable JSON copy of your personal data processed under
            the DPDP Act 2023.
          </Text>
          <View className="border-border/40 bg-card mt-3 flex-row items-center rounded-full border px-3 py-1">
            <View className="bg-primary mr-1.5 h-2 w-2 rounded-full" />
            <Text size="l2" variant="muted" className="font-semibold tracking-wider uppercase">
              Section 11 Compliant
            </Text>
          </View>
        </SimpleCard>

        {/* What is Included List */}
        <SimpleCard title="Included in your export">
          <View>
            {EXPORT_CATEGORIES.map((item, index) => (
              <View key={index} className="flex-row items-center py-2.5">
                <View className="bg-muted/40 border-border/40 mr-4 h-11 w-11 items-center justify-center rounded-sm border">
                  <Ionicons name={item.icon} size={22} color={foreground} />
                </View>
                <View className="flex-1">
                  <Text size="p2" className="text-foreground font-bold">
                    {item.title}
                  </Text>
                  <Text size="p2" variant="muted" className="mt-0.5 text-xs leading-relaxed">
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </SimpleCard>

        {/* Technical Specs Card + Format Toggle */}
        <SimpleCard title="Export Format">
          <View className="mb-3 flex-row gap-2.5">
            <AppPressable
              onPress={() => setSelectedFormat('json')}
              disabled={isExporting}
              className={cn(
                'flex-1 rounded-sm border p-3',
                selectedFormat === 'json'
                  ? 'border-primary bg-primary/10'
                  : 'border-border/50 bg-muted/40'
              )}>
              <View className="mb-1 flex-row items-center justify-between">
                <Text
                  size="p2"
                  className={cn(
                    'font-extrabold',
                    selectedFormat === 'json' ? 'text-primary' : 'text-foreground'
                  )}>
                  JSON Archive
                </Text>
                <Ionicons
                  name={selectedFormat === 'json' ? 'radio-button-on' : 'radio-button-off'}
                  size={16}
                  color={selectedFormat === 'json' ? colors.primary : colors.mutedForeground}
                />
              </View>
              <Text size="l2" variant="muted" className="text-[11px] leading-snug">
                Complete DPDP profile, consents & ledgers
              </Text>
            </AppPressable>

            <AppPressable
              onPress={() => setSelectedFormat('csv')}
              disabled={isExporting}
              className={cn(
                'flex-1 rounded-sm border p-3',
                selectedFormat === 'csv'
                  ? 'border-primary bg-primary/10'
                  : 'border-border/50 bg-muted/40'
              )}>
              <View className="mb-1 flex-row items-center justify-between">
                <Text
                  size="p2"
                  className={cn(
                    'font-extrabold',
                    selectedFormat === 'csv' ? 'text-primary' : 'text-foreground'
                  )}>
                  CSV Ledger
                </Text>
                <Ionicons
                  name={selectedFormat === 'csv' ? 'radio-button-on' : 'radio-button-off'}
                  size={16}
                  color={selectedFormat === 'csv' ? colors.primary : colors.mutedForeground}
                />
              </View>
              <Text size="l2" variant="muted" className="text-[11px] leading-snug">
                Flat Excel-ready transaction sheet
              </Text>
            </AppPressable>
          </View>

          <View className="border-border/40 flex-row justify-between border-b py-2.5">
            <Text size="p2" variant="muted" className="text-xs">
              Selected Format
            </Text>
            <Text size="p2" className="text-foreground font-bold">
              {selectedFormat === 'csv' ? 'CSV (UTF-8 BOM)' : 'JSON (UTF-8)'}
            </Text>
          </View>

          <View className="border-border/40 flex-row justify-between border-b py-2.5">
            <Text size="p2" variant="muted" className="text-xs">
              Delivery Method
            </Text>
            <Text size="p2" className="text-foreground font-bold">
              Direct Save & Share
            </Text>
          </View>

          <View className="flex-row justify-between pt-2.5">
            <Text size="p2" variant="muted" className="text-xs">
              Governing Regulation
            </Text>
            <Text size="p2" className="text-foreground font-bold">
              DPDP Act 2023 (Sec 11)
            </Text>
          </View>
        </SimpleCard>
      </ScrollContainer>

      {/* Fixed Bottom Action CTA */}
      <ScreenFooter>
        <Button
          variant="primary"
          label={
            isExporting
              ? 'Generating Export...'
              : selectedFormat === 'csv'
                ? 'Download CSV Ledger'
                : 'Download JSON Archive'
          }
          icon={<Ionicons name="download-outline" size={20} color={colors.white} />}
          onPress={() => void exportData(selectedFormat)}
          loading={isExporting}
          disabled={isExporting}
          className="w-full rounded-sm"
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
