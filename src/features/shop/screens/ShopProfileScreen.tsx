import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { toast } from '@/components/primitives/toast';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useUpdateShop, useUpdateShopModules } from '@/features/shop/api/useShopApi';
import type { BusinessType } from '@/types/pos';
import { cn } from '@/utils/cn';
import { isValidUpiId } from '@/utils/upi';

const VERTICALS: Array<{ key: BusinessType; label: string }> = [
  { key: 'kirana', label: 'Kirana' },
  { key: 'medical', label: 'Medical' },
  { key: 'garments', label: 'Garments' },
  { key: 'hardware', label: 'Hardware' },
  { key: 'general', label: 'General' },
];

const MODULE_OPTIONS = [
  { key: 'expiry_tracking', label: 'Batch & Expiry Tracking', subtitle: 'Track expiring stock & FEFO' },
  { key: 'loose_items', label: 'Loose / Weight Items', subtitle: 'Sell by kg, g, litre or meter' },
  { key: 'gst_billing', label: 'GST Tax Slabs', subtitle: 'Show CGST/SGST breakdown' },
  { key: 'smart_qr', label: 'Smart Invoice QR v1.0', subtitle: 'Embed scannable bill JSON QR' },
];

interface ShopProfileScreenProps {
  onSaved: () => void;
}

export const ShopProfileScreen: React.FC<ShopProfileScreenProps> = ({ onSaved }) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const updateShopStore = useShopStore((s) => s.updateShop);
  const updateShop = useUpdateShop();
  const updateModules = useUpdateShopModules();

  const [name, setName] = useState(activeShop?.name ?? '');
  const [businessType, setBusinessType] = useState<BusinessType>(
    (activeShop?.business_type as BusinessType) ?? 'general'
  );
  const [gstin, setGstin] = useState(activeShop?.gstin ?? '');
  const [upiId, setUpiId] = useState(activeShop?.upi_id ?? '');
  const [phone, setPhone] = useState(activeShop?.phone ?? '');
  const [address, setAddress] = useState(activeShop?.address ?? '');
  const [invoicePrefix, setInvoicePrefix] = useState(activeShop?.invoice_prefix ?? 'INV');
  const [modules, setModules] = useState<Record<string, boolean>>(() => ({
    expiry_tracking: true,
    loose_items: true,
    gst_billing: true,
    smart_qr: true,
    ...(activeShop?.modules_config_json ?? {}),
  }));

  const isSaving = updateShop.isPending || updateModules.isPending;
  const inputClass = 'min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground';
  const placeholderColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  const handleSave = async () => {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      toast.error('Please enter a valid shop name.');
      return;
    }
    const cleanUpi = upiId.trim();
    if (cleanUpi && !isValidUpiId(cleanUpi)) {
      toast.error('Please enter a valid UPI ID (e.g. shopname@okaxis).');
      return;
    }

    try {
      const updated = await updateShop.mutateAsync({
        name: cleanName,
        business_type: businessType,
        gstin: gstin.trim().toUpperCase() || null,
        upi_id: cleanUpi || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        invoice_prefix: invoicePrefix.trim().toUpperCase() || 'INV',
      });
      await updateModules.mutateAsync({ enabled_modules: modules });
      updateShopStore({
        ...updated,
        modules_config_json: { ...updated.modules_config_json, ...modules },
      });
      onSaved();
    } catch {
      // Errors toasted by useAppMutation
    }
  };

  return (
    <ScreenContainer>
      <Header title="Shop Profile & UPI" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-4 pt-3">
          {/* Shop Identity */}
          <View className="gap-3.5 rounded-2xl border border-border bg-card p-4">
            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Name *
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Shop name"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Business Type
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {VERTICALS.map((v) => {
                  const active = businessType === v.key;
                  return (
                    <Pressable
                      key={v.key}
                      onPress={() => setBusinessType(v.key)}
                      className={cn(
                        'min-h-10 items-center justify-center rounded-xl border px-3 active:opacity-75',
                        active ? 'border-primary bg-emerald-soft' : 'border-border bg-muted'
                      )}>
                      <Text
                        size="c1"
                        className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                        {v.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                UPI ID (Dynamic Payment QR)
              </Text>
              <TextInput
                value={upiId}
                onChangeText={setUpiId}
                autoCapitalize="none"
                placeholder="shopname@okaxis"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 gap-1.5">
                <Text size="l1" className="font-semibold text-foreground">
                  GSTIN
                </Text>
                <TextInput
                  value={gstin}
                  onChangeText={(v) => setGstin(v.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={15}
                  placeholder="Optional"
                  placeholderTextColor={placeholderColor}
                  className={inputClass}
                />
              </View>
              <View className="w-28 gap-1.5">
                <Text size="l1" className="font-semibold text-foreground">
                  Bill Prefix
                </Text>
                <TextInput
                  value={invoicePrefix}
                  onChangeText={(v) => setInvoicePrefix(v.toUpperCase().slice(0, 10))}
                  autoCapitalize="characters"
                  placeholder="INV"
                  placeholderTextColor={placeholderColor}
                  className={inputClass}
                />
              </View>
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Phone
              </Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Address
              </Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Shop address printed on bills"
                placeholderTextColor={placeholderColor}
                multiline
                className="min-h-20 rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-foreground"
              />
            </View>
          </View>

          {/* Feature Modules */}
          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            <View className="flex-row items-center gap-2 border-b border-border/60 px-4 py-3">
              <Ionicons name="options-outline" size={18} color={colors.primary} />
              <Text size="p2" className="font-bold text-foreground">
                Active Shop Modules
              </Text>
            </View>
            {MODULE_OPTIONS.map((mod, idx) => (
              <View
                key={mod.key}
                className={`flex-row items-center justify-between px-4 py-3 ${
                  idx > 0 ? 'border-t border-border/50' : ''
                }`}>
                <View className="flex-1 pr-3">
                  <Text size="p2" className="font-semibold text-foreground">
                    {mod.label}
                  </Text>
                  <Text size="c1" variant="muted">
                    {mod.subtitle}
                  </Text>
                </View>
                <Switch
                  value={Boolean(modules[mod.key])}
                  onValueChange={(val) =>
                    setModules((prev) => ({ ...prev, [mod.key]: val }))
                  }
                  trackColor={{ false: colors.muted, true: colors.primary }}
                />
              </View>
            ))}
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          className={`min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80 ${
            isSaving ? 'opacity-60' : ''
          }`}>
          <Text size="p1" className="font-bold text-highlight-foreground">
            {isSaving ? 'Saving...' : 'Save Shop Settings'}
          </Text>
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
