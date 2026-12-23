import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useUpdateInvoiceConfig } from '@/features/invoice-designer/api/useInvoiceDesignerApi';
import type { InvoiceTemplateType } from '@/types/pos';
import { cn } from '@/utils/cn';

const TEMPLATES: Array<{ key: InvoiceTemplateType; label: string }> = [
  { key: '58mm', label: 'Thermal 58mm' },
  { key: '80mm', label: 'Thermal 80mm' },
  { key: 'a4', label: 'Standard A4' },
  { key: 'minimal', label: 'Minimal' },
];

const ACCENT_SWATCHES = ['#00AF66', '#07382D', '#1474BA', '#D97706'] as const;

interface InvoiceDesignerScreenProps {
  onSaved: () => void;
}

export const InvoiceDesignerScreen: React.FC<InvoiceDesignerScreenProps> = ({ onSaved }) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const updateShop = useShopStore((s) => s.updateShop);
  const updateConfig = useUpdateInvoiceConfig();

  const initial = activeShop?.invoice_config_json ?? {};
  const [template, setTemplate] = useState<InvoiceTemplateType>(initial.template ?? '80mm');
  const [showLogo, setShowLogo] = useState(initial.show_logo ?? true);
  const [showGstin, setShowGstin] = useState(initial.show_gstin ?? true);
  const [showCustomerPhone, setShowCustomerPhone] = useState(initial.show_customer_phone ?? true);
  const [showSmartQr, setShowSmartQr] = useState(initial.show_smart_qr ?? true);
  const [showUpiQr, setShowUpiQr] = useState(initial.show_upi_qr ?? true);
  const [footerMessage, setFooterMessage] = useState(
    initial.footer_message ?? 'Thank you for shopping with us!'
  );
  const [accentColor, setAccentColor] = useState<string>(colors.primary);

  const handleSave = async () => {
    const config = {
      template,
      show_logo: showLogo,
      show_gstin: showGstin,
      show_customer_phone: showCustomerPhone,
      show_smart_qr: showSmartQr,
      show_upi_qr: showUpiQr,
      footer_message: footerMessage.trim(),
    };
    try {
      await updateConfig.mutateAsync(config);
      updateShop({ invoice_config_json: config });
      onSaved();
    } catch {
      // Handled by hook toast
    }
  };

  const toggles: Array<{ label: string; value: boolean; set: (v: boolean) => void }> = [
    { label: 'Show Shop Logo', value: showLogo, set: setShowLogo },
    { label: 'Show GSTIN', value: showGstin, set: setShowGstin },
    { label: 'Show Customer Phone', value: showCustomerPhone, set: setShowCustomerPhone },
    { label: 'Embed Smart Invoice QR', value: showSmartQr, set: setShowSmartQr },
    { label: 'Show UPI Payment QR', value: showUpiQr, set: setShowUpiQr },
  ];

  return (
    <ScreenContainer>
      <Header title="Invoice Designer" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-5 pt-3">
          {/* Live Receipt Preview */}
          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            <View className="h-2 w-full" style={{ backgroundColor: accentColor }} />
            <View className="p-4">
              <Text size="c1" className="mb-1 font-bold uppercase" style={{ color: accentColor }}>
                Live Preview • {template}
              </Text>
              <Text size="s2" className="font-bold text-foreground">
                {activeShop?.name ?? 'Your Shop Name'}
              </Text>
              {showGstin && (
                <Text size="c1" variant="muted">
                  GSTIN: {activeShop?.gstin || '27AAPFU0939F1ZV'}
                </Text>
              )}
              <View className="my-3 border-t border-dashed border-border" />
              <View className="flex-row justify-between">
                <Text size="p2" className="text-foreground">
                  1 × Basmati Rice
                </Text>
                <Text
                  size="p2"
                  className="font-bold text-foreground"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  ₹105.00
                </Text>
              </View>
              {(showSmartQr || showUpiQr) && (
                <View className="mt-3 items-center rounded-xl bg-muted py-2.5">
                  <Ionicons name="qr-code-outline" size={32} color={accentColor} />
                  <Text size="c1" variant="muted" className="mt-1">
                    {showSmartQr && showUpiQr
                      ? 'UPI + Smart Invoice QR'
                      : showSmartQr
                        ? 'Smart Invoice QR'
                        : 'UPI Payment QR'}
                  </Text>
                </View>
              )}
              <View className="my-3 border-t border-dashed border-border" />
              <Text size="c1" variant="muted" className="text-center">
                {footerMessage || 'Thank you!'}
              </Text>
            </View>
          </View>

          {/* Accent Color Swatches */}
          <View className="gap-2">
            <Text size="l1" className="font-semibold text-foreground">
              Preview Accent Color
            </Text>
            <View className="flex-row gap-3">
              {ACCENT_SWATCHES.map((hex) => {
                const selected = accentColor === hex;
                return (
                  <Pressable
                    key={hex}
                    onPress={() => setAccentColor(hex)}
                    className={cn(
                      'h-11 w-11 items-center justify-center rounded-full border-2 active:opacity-80',
                      selected ? 'border-foreground' : 'border-transparent'
                    )}
                    style={{ backgroundColor: hex }}>
                    {selected && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Template Picker */}
          <View className="gap-2">
            <Text size="l1" className="font-semibold text-foreground">
              Template Style
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {TEMPLATES.map((t) => {
                const active = template === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setTemplate(t.key)}
                    className={cn(
                      'min-h-11 items-center justify-center rounded-xl border px-3.5 active:opacity-70',
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                    )}>
                    <Text
                      size="p2"
                      className={cn('font-semibold', active ? 'text-primary' : 'text-foreground')}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Element Toggles */}
          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            {toggles.map((item, idx) => (
              <View
                key={item.label}
                className={cn(
                  'min-h-14 flex-row items-center justify-between px-4 py-2',
                  idx > 0 && 'border-t border-border/50'
                )}>
                <Text size="p2" className="font-medium text-foreground">
                  {item.label}
                </Text>
                <Switch
                  value={item.value}
                  onValueChange={item.set}
                  trackColor={{ false: colors.muted, true: colors.primary }}
                />
              </View>
            ))}
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Footer Message
            </Text>
            <TextInput
              value={footerMessage}
              onChangeText={setFooterMessage}
              placeholder="Thank you for visiting!"
              placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
              className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
            />
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Pressable
          onPress={() => void handleSave()}
          disabled={updateConfig.isPending}
          className={`min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80 ${
            updateConfig.isPending ? 'opacity-60' : ''
          }`}>
          <Text size="p1" className="font-bold text-highlight-foreground">
            {updateConfig.isPending ? 'Saving...' : 'Save Invoice Design'}
          </Text>
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
