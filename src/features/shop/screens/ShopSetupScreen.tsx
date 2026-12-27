import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { VERTICAL_LIST } from '@/core/config/verticalConfig';
import {
  inventoryModeToFlags,
  type InventoryMode,
} from '@/core/hooks/useInventoryMode';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useShopSession } from '@/core/providers/ShopProvider';
import { InventoryModePicker } from '@/features/shop/components/InventoryModePicker';
import { ShopLogoAvatar } from '@/features/shop/components/ShopLogoAvatar';
import { pickShopLogo } from '@/features/shop/utils/pickShopLogo';
import type { BusinessType, LocalImageAsset } from '@/types/pos';
import { cn } from '@/utils/cn';
import { isValidUpiId } from '@/utils/upi';
import { isValidEmail } from '@/utils/validation';

interface ShopSetupScreenProps {
  mode?: 'onboarding' | 'create';
  onComplete: () => void;
}

export const ShopSetupScreen: React.FC<ShopSetupScreenProps> = ({
  mode = 'onboarding',
  onComplete,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const { createAndEnterShop, quota } = useShopSession();

  const [businessType, setBusinessType] = useState<BusinessType>('kirana');
  const [inventoryMode, setInventoryMode] = useState<InventoryMode>('flexible');
  const [shopName, setShopName] = useState('');
  const [gstin, setGstin] = useState('');
  const [upiId, setUpiId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [logoAsset, setLogoAsset] = useState<LocalImageAsset | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCreateMode = mode === 'create';
  const limitLabel =
    quota?.max_shops_limit === null || quota?.max_shops_limit === undefined
      ? '∞'
      : String(quota.max_shops_limit);

  const handlePickLogo = async () => {
    const picked = await pickShopLogo('gallery');
    if (picked) setLogoAsset(picked);
  };

  const handleSubmit = async () => {
    const cleanName = shopName.trim();
    if (cleanName.length < 2) {
      toast.error('Please enter your shop name.');
      return;
    }
    const cleanUpi = upiId.trim();
    if (cleanUpi && !isValidUpiId(cleanUpi)) {
      toast.error('Please enter a valid UPI ID (e.g. shopname@okaxis).');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const modeFlags = inventoryModeToFlags(inventoryMode);
      const created = await createAndEnterShop(
        {
          name: cleanName,
          business_type: businessType,
          gstin: gstin.trim().toUpperCase() || null,
          upi_id: cleanUpi || null,
          phone: phone.trim() || null,
          email: cleanEmail || null,
          address: address.trim() || null,
          track_inventory: modeFlags.track_inventory,
          allow_negative_stock: modeFlags.allow_negative_stock,
        },
        logoAsset
      );
      if (created) {
        onComplete();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <Header
        title={isCreateMode ? 'Create New Shop' : '1-Minute Shop Setup'}
        showBackButton={isCreateMode}
      />
      <View className="h-1 w-full bg-muted">
        <View className="h-1 w-full bg-primary" />
      </View>

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-3.5 pt-4">
          {/* Quota Pill */}
          {quota ? (
            <View className="flex-row items-center justify-between rounded-2xl border border-primary/25 bg-emerald-soft px-3.5 py-2.5">
              <View className="flex-row items-center gap-2">
                <Ionicons name="storefront-outline" size={16} color={colors.primary} />
                <Text size="c1" className="font-bold capitalize text-foreground">
                  {quota.effective_plan_code} Plan
                </Text>
              </View>
              <Text size="c1" variant="primary" className="font-bold">
                {quota.shops_owned_count} / {limitLabel} shops used
              </Text>
            </View>
          ) : null}

          {/* Optional Shop Logo Picker */}
          <Pressable
            onPress={() => void handlePickLogo()}
            className="flex-row items-center gap-3.5 rounded-2xl border border-border bg-card p-3.5 active:opacity-80">
            <ShopLogoAvatar
              name={shopName || 'New Shop'}
              logoUrl={logoAsset?.uri ?? null}
              size={58}
              showCameraBadge
            />
            <View className="flex-1">
              <Text size="p2" className="font-bold text-foreground">
                {logoAsset ? 'Change Shop Logo' : 'Add Shop Logo (Optional)'}
              </Text>
              <Text size="c1" variant="muted" className="mt-0.5">
                Shown on bills, PDFs & shop switcher (PNG/JPG, max 2 MB)
              </Text>
            </View>
            {logoAsset ? (
              <Pressable
                hitSlop={8}
                onPress={() => setLogoAsset(null)}
                className="rounded-full bg-error-soft px-2.5 py-1">
                <Text size="c1" variant="error" className="font-bold">
                  Clear
                </Text>
              </Pressable>
            ) : null}
          </Pressable>

          <View>
            <Text size="s2" className="font-bold text-foreground">
              Choose your business type
            </Text>
            <Text size="c1" variant="muted" className="mt-1">
              Data add hone ke baad category change nahi hogi. Nayi category ke liye alag shop bana sakte hain.
            </Text>
          </View>

          <View className="gap-2.5">
            {VERTICAL_LIST.map((v) => {
              const active = businessType === v.key;
              return (
                <Pressable
                  key={v.key}
                  onPress={() => setBusinessType(v.key)}
                  className={cn(
                    'min-h-16 flex-row items-center gap-3 rounded-2xl border p-3.5 active:opacity-80',
                    active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                  )}>
                  <Ionicons
                    name={v.icon}
                    size={22}
                    color={active ? colors.primary : colors.mutedForeground}
                  />
                  <View className="flex-1">
                    <Text size="p2" className="font-semibold text-foreground">
                      {v.label}
                    </Text>
                    <Text size="c1" variant="muted">
                      {v.subtitle}
                    </Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>

          {/* Inventory Tracking Mode Selector */}
          <View className="gap-2 border-t border-border/60 pt-3">
            <View>
              <Text size="s2" className="font-bold text-foreground">
                {t('inventoryMode.sectionTitle')}
              </Text>
              <Text size="c1" variant="muted" className="mt-0.5">
                {t('inventoryMode.sectionSubtitle')}
              </Text>
            </View>
            <InventoryModePicker value={inventoryMode} onChange={setInventoryMode} />
          </View>

          <View className="gap-3.5">
            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Name *
              </Text>
              <Input
                value={shopName}
                onChangeText={setShopName}
                placeholder="e.g. Sharma Auto Parts"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                GSTIN (Optional)
              </Text>
              <Input
                value={gstin}
                onChangeText={(val) => setGstin(val.toUpperCase())}
                autoCapitalize="characters"
                maxLength={15}
                placeholder="27AAPFU0939F1ZV"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                UPI ID for Direct Payments (Optional)
              </Text>
              <Input
                value={upiId}
                onChangeText={setUpiId}
                autoCapitalize="none"
                placeholder="shopname@okaxis"
              />
            </View>

            <View className="gap-1.5 border-t border-border/60 pt-3">
              <Text size="c1" variant="muted" className="font-semibold uppercase">
                Contact & Bill Details (Optional)
              </Text>
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Phone (Optional)
              </Text>
              <Input
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Email (Optional)
              </Text>
              <Input
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="shop@example.com"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Address (Optional)
              </Text>
              <Input
                value={address}
                onChangeText={setAddress}
                placeholder="Printed on bills & receipts"
                multiline
              />
            </View>
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          variant="highlight"
          label={
            isSubmitting
              ? 'Creating shop...'
              : isCreateMode
                ? 'Create Shop'
                : `Start Using ${BRAND_CONFIG.name}`
          }
          loading={isSubmitting}
          disabled={shopName.trim().length < 2 || isSubmitting}
          onPress={() => void handleSubmit()}
          rightIcon={
            <Ionicons name="arrow-forward" size={18} color={colors.highlightForeground} />
          }
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
