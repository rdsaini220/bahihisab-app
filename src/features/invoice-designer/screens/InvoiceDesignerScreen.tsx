import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useAuthStore } from '@/core/store/auth.store';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useUpdateInvoiceConfig } from '@/features/invoice-designer/api/useInvoiceDesignerApi';
import type { InvoiceTemplateType } from '@/types/pos';
import { cn } from '@/utils/cn';
import { BahiKhataPreview } from '../components/BahiKhataPreview';

const TEMPLATES: Array<{ key: InvoiceTemplateType; label: string }> = [
  { key: 'bahikhata', label: 'Bahi-Khata Parchi' },
  { key: '80mm', label: 'Thermal 80mm' },
  { key: '58mm', label: 'Thermal 58mm' },
  { key: 'a4', label: 'Standard A4' },
  { key: 'minimal', label: 'Minimal' },
];

const ACCENT_SWATCHES = ['#00AF66', '#07382D', '#1474BA', '#111827', '#9F2D2D'] as const;

interface InvoiceDesignerScreenProps {
  onSaved: () => void;
}

export const InvoiceDesignerScreen: React.FC<InvoiceDesignerScreenProps> = ({ onSaved }) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const vertical = useVerticalConfig();
  const authEmail = useAuthStore((s) => s.user?.email);
  const updateShop = useShopStore((s) => s.updateShop);
  const updateConfig = useUpdateInvoiceConfig();

  const initial = activeShop?.invoice_config_json ?? {};
  const [template, setTemplate] = useState<InvoiceTemplateType>(initial.template ?? 'bahikhata');
  const [showLogo, setShowLogo] = useState(initial.show_logo ?? true);
  const [showGstin, setShowGstin] = useState(initial.show_gstin ?? true);
  const [showCustomerPhone, setShowCustomerPhone] = useState(initial.show_customer_phone ?? true);
  const [showAuspicious, setShowAuspicious] = useState(initial.show_auspicious_header ?? true);
  const [auspiciousText, setAuspiciousText] = useState(
    initial.auspicious_text ?? '॥ श्री गणेशाय नमः ॥'
  );
  const [showSmartQr, setShowSmartQr] = useState(initial.show_smart_qr ?? true);
  const [showUpiQr, setShowUpiQr] = useState(initial.show_upi_qr ?? true);
  const [footerNote, setFooterNote] = useState(
    initial.footer_note ?? initial.footer_message ?? 'Dhanyawad! Dobara padharein.'
  );
  const [accentColor, setAccentColor] = useState<string>(initial.accent_color ?? '#111827');

  const handleSave = async () => {
    const cleanFooter = footerNote.trim() || 'Thank you! Visit again.';
    const config = {
      template,
      show_logo: showLogo,
      show_gstin: showGstin,
      show_customer_phone: showCustomerPhone,
      show_auspicious_header: showAuspicious,
      auspicious_text: auspiciousText.trim() || '॥ श्री गणेशाय नमः ॥',
      accent_color: accentColor,
      show_smart_qr: showSmartQr,
      show_upi_qr: showUpiQr,
      footer_note: cleanFooter,
      footer_message: cleanFooter,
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
    ...(template === 'bahikhata'
      ? [{ label: 'Top Header (॥ श्री गणेशाय नमः ॥)', value: showAuspicious, set: setShowAuspicious }]
      : []),
    { label: 'Show Shop Logo', value: showLogo, set: setShowLogo },
    { label: 'Show GSTIN', value: showGstin, set: setShowGstin },
    { label: 'Show Customer Mobile', value: showCustomerPhone, set: setShowCustomerPhone },
    { label: 'Embed Smart Invoice QR', value: showSmartQr, set: setShowSmartQr },
    { label: 'Show UPI Payment QR', value: showUpiQr, set: setShowUpiQr },
  ];

  return (
    <ScreenContainer>
      <Header title="Invoice Designer" subtitle="Bahi-Khata Parchi & Thermal" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-5 pt-4">
          <BahiKhataPreview
            businessType={activeShop?.business_type}
            shopName={activeShop?.name ?? 'Your Shop Name'}
            shopLogoUrl={activeShop?.logo_url}
            shopGstin={activeShop?.gstin}
            shopPhone={activeShop?.phone}
            shopEmail={activeShop?.email || authEmail}
            shopUpiId={activeShop?.upi_id}
            shopAddress={activeShop?.address}
            template={template}
            accentColor={accentColor}
            showAuspicious={showAuspicious}
            auspiciousText={auspiciousText}
            showLogo={showLogo}
            showGstin={showGstin}
            showCustomerPhone={showCustomerPhone}
            showSmartQr={showSmartQr}
            showUpiQr={showUpiQr}
            showVehicleSample={vertical.supportsVehicleDetails}
            footerNote={footerNote}
          />

          {/* Template Picker */}
          <View className="gap-2">
            <Text size="l1" className="font-semibold text-foreground">
              Invoice Style
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {TEMPLATES.map((t) => {
                const active = template === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setTemplate(t.key)}
                    className={cn(
                      'min-h-10 items-center justify-center rounded-full border px-3.5 active:opacity-75',
                      active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                    )}>
                    <Text
                      size="c1"
                      className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Ink / Accent Swatches */}
          <View className="gap-2">
            <Text size="l1" className="font-semibold text-foreground">
              Ledger Ink Color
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

          {template === 'bahikhata' && showAuspicious ? (
            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Top Invocation Line
              </Text>
              <Input
                value={auspiciousText}
                onChangeText={setAuspiciousText}
                placeholder="॥ श्री गणेशाय नमः ॥"
              />
            </View>
          ) : null}

          {/* Element Toggles */}
          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            {toggles.map((item, idx) => (
              <View
                key={item.label}
                className={cn(
                  'min-h-14 flex-row items-center justify-between px-4 py-2',
                  idx > 0 && 'border-t border-border/50'
                )}>
                <Text size="p2" className="flex-1 pr-3 font-medium text-foreground">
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
            <Input
              value={footerNote}
              onChangeText={setFooterNote}
              placeholder="Dhanyawad! Dobara padharein."
            />
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          variant="highlight"
          label={updateConfig.isPending ? 'Saving...' : 'Save Invoice Design'}
          loading={updateConfig.isPending}
          disabled={updateConfig.isPending}
          onPress={() => void handleSave()}
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
