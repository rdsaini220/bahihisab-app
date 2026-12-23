import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { toast } from '@/components/primitives/toast';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import { useCreateShop } from '@/features/shop/api/useShopApi';
import type { BusinessType, ShopRole } from '@/types/pos';
import { cn } from '@/utils/cn';
import { isValidUpiId } from '@/utils/upi';

const VERTICALS: Array<{
  key: BusinessType;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'kirana', label: 'Kirana / Grocery', subtitle: 'Loose items, kg/g & expiry', icon: 'basket-outline' },
  { key: 'medical', label: 'Medical / Pharmacy', subtitle: 'Batch, expiry & composition', icon: 'medkit-outline' },
  { key: 'garments', label: 'Garments / Apparel', subtitle: 'Size, color & variants', icon: 'shirt-outline' },
  { key: 'hardware', label: 'Hardware / Electrical', subtitle: 'Box, meter & bulk units', icon: 'construct-outline' },
  { key: 'general', label: 'General Store', subtitle: 'Fast scan & standard billing', icon: 'storefront-outline' },
];

interface ShopSetupScreenProps {
  onComplete: () => void;
}

export const ShopSetupScreen: React.FC<ShopSetupScreenProps> = ({ onComplete }) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const setTokens = useAuthStore((s) => s.setTokens);
  const setActiveShop = useShopStore((s) => s.setActiveShop);
  const createShop = useCreateShop();

  const [businessType, setBusinessType] = useState<BusinessType>('kirana');
  const [shopName, setShopName] = useState('');
  const [gstin, setGstin] = useState('');
  const [upiId, setUpiId] = useState('');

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

    try {
      const result = await createShop.mutateAsync({
        name: cleanName,
        business_type: businessType,
        gstin: gstin.trim().toUpperCase() || null,
        upi_id: cleanUpi || null,
      });
      setTokens(result.accessToken, result.refreshToken);
      setActiveShop(result.shop, result.active_shop_role as ShopRole);
      onComplete();
    } catch {
      // Error toast already handled by useAppMutation
    }
  };

  return (
    <ScreenContainer includeSafeArea>
      <Header title="1-Minute Shop Setup" />
      <View className="h-1 w-full bg-muted">
        <View className="h-1 w-full bg-primary" />
      </View>

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-5 pt-2">
          <View>
            <Text size="s2" className="font-bold text-foreground">
              Choose your business type
            </Text>
            <Text size="c1" variant="muted" className="mt-1">
              Product fields and alerts adapt automatically for your shop.
            </Text>
          </View>

          <View className="gap-2.5">
            {VERTICALS.map((v) => {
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

          <View className="gap-3.5">
            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Shop Name *
              </Text>
              <TextInput
                value={shopName}
                onChangeText={setShopName}
                placeholder="e.g. Sharma Kirana Store"
                placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                GSTIN (Optional)
              </Text>
              <TextInput
                value={gstin}
                onChangeText={(val) => setGstin(val.toUpperCase())}
                autoCapitalize="characters"
                maxLength={15}
                placeholder="27AAPFU0939F1ZV"
                placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
              />
            </View>

            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                UPI ID for Direct Payments (Optional)
              </Text>
              <TextInput
                value={upiId}
                onChangeText={setUpiId}
                autoCapitalize="none"
                placeholder="shopname@okaxis"
                placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
              />
            </View>
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Pressable
          onPress={handleSubmit}
          disabled={shopName.trim().length < 2 || createShop.isPending}
          className={`min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-highlight px-6 active:opacity-80 ${
            shopName.trim().length < 2 || createShop.isPending ? 'opacity-60' : ''
          }`}>
          <Text size="p1" className="font-bold text-highlight-foreground">
            {createShop.isPending ? 'Setting up...' : `Start Using ${BRAND_CONFIG.name}`}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={colors.highlightForeground} />
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
