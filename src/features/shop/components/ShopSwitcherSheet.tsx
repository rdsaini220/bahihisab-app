import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { useTheme } from '@/core/hooks/useTheme';
import { getVerticalConfig } from '@/core/config/verticalConfig';
import { ShopLogoAvatar } from './ShopLogoAvatar';
import type { ShopQuotaSummary, ShopSummaryItem } from '@/types/pos';
import { cn } from '@/utils/cn';

interface ShopSwitcherSheetProps {
  visible: boolean;
  shops: ShopSummaryItem[];
  quota: ShopQuotaSummary | null;
  activeShopId: string | null;
  isSwitching: boolean;
  onClose: () => void;
  onSelectShop: (shopId: string) => void;
  onCreateNew: () => void;
  onUpgrade: () => void;
}

export const ShopSwitcherSheet: React.FC<ShopSwitcherSheetProps> = ({
  visible,
  shops,
  quota,
  activeShopId,
  isSwitching,
  onClose,
  onSelectShop,
  onCreateNew,
  onUpgrade,
}) => {
  const { colors } = useTheme();
  const limitLabel =
    quota?.max_shops_limit === null || quota?.max_shops_limit === undefined
      ? 'Unlimited'
      : String(quota.max_shops_limit);
  const atLimit = Boolean(quota && !quota.can_create_shop);

  return (
    <KeyboardSheet
      visible={visible}
      onClose={onClose}
      header={
        <View className="mb-3 flex-row items-center justify-between border-b border-border/60 pb-3">
          <View className="flex-1 pr-2">
            <Text size="s2" className="font-bold text-foreground">
              Switch Shop
            </Text>
            {quota ? (
              <Text size="c1" variant="muted" className="mt-0.5 capitalize">
                {quota.shops_owned_count} / {limitLabel} owned shops • {quota.effective_plan_code} plan
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={18} color={colors.foreground} />
          </Pressable>
        </View>
      }>
      <View className="gap-3 pb-1">
        {isSwitching ? (
          <View className="items-center justify-center gap-2 py-8">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text size="p2" variant="muted">
              Switching shop & loading data...
            </Text>
          </View>
        ) : (
          <View className="gap-2.5">
            {shops.map((shop) => {
              const isActive = shop.shop_id === activeShopId;
              const vCfg = getVerticalConfig(shop.business_type);
              return (
                <Pressable
                  key={shop.shop_id}
                  onPress={() => onSelectShop(shop.shop_id)}
                  className={cn(
                    'flex-row items-center gap-3 rounded-2xl border p-3 active:opacity-80',
                    isActive ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                  )}>
                  <ShopLogoAvatar name={shop.name} logoUrl={shop.logo_url} size={42} />
                  <View className="min-w-0 flex-1">
                    <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                      {shop.name}
                    </Text>
                    <View className="mt-1 flex-row items-center gap-1.5">
                      <View className="rounded-full bg-muted px-2 py-0.5">
                        <Text size="c1" className="font-semibold text-foreground">
                          {vCfg.shortLabel}
                        </Text>
                      </View>
                      <Text size="c1" variant="muted" className="capitalize">
                        {shop.role}
                      </Text>
                    </View>
                  </View>
                  {isActive ? (
                    <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        <View className="mt-2 gap-2">
          {atLimit ? (
            <Button
              variant="highlight"
              label={`Upgrade for More Shops (${quota?.shops_owned_count}/${limitLabel})`}
              onPress={onUpgrade}
              leftIcon={<Ionicons name="sparkles" size={16} color={colors.highlightForeground} />}
            />
          ) : (
            <Button
              variant="highlight"
              label="+ Create New Shop"
              onPress={onCreateNew}
              disabled={isSwitching}
            />
          )}
        </View>
      </View>
    </KeyboardSheet>
  );
};
