import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { useTheme } from '@/core/hooks/useTheme';
import type { ShopQuotaSummary } from '@/types/pos';

interface ShopLimitModalProps {
  visible: boolean;
  quota: ShopQuotaSummary | null;
  onClose: () => void;
  onUpgrade: () => void;
}

const TIERS = [
  { name: 'Free', count: '2 shops' },
  { name: 'Starter', count: '5 shops' },
  { name: 'Pro', count: '10 shops' },
  { name: 'Enterprise', count: '50 shops' },
];

export const ShopLimitModal: React.FC<ShopLimitModalProps> = ({
  visible,
  quota,
  onClose,
  onUpgrade,
}) => {
  const { colors } = useTheme();
  const planName = (quota?.effective_plan_code ?? 'free').toUpperCase();

  return (
    <KeyboardSheet
      visible={visible}
      onClose={onClose}
      header={
        <View className="mb-3 flex-row items-center justify-between border-b border-border/60 pb-3">
          <Text size="s2" className="font-bold text-foreground">
            Shop Limit Reached
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={18} color={colors.foreground} />
          </Pressable>
        </View>
      }>
      <View className="gap-4 pb-1">
        <View className="items-center gap-2 rounded-2xl border border-warning/30 bg-warning-soft p-4">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-card">
            <Ionicons name="storefront-outline" size={24} color={colors.warningDark} />
          </View>
          <Text size="p2" className="text-center font-bold text-foreground">
            {planName} Plan Limit: {quota?.shops_owned_count ?? 0} / {quota?.max_shops_limit ?? 2} shops
          </Text>
          <Text size="c1" variant="muted" className="text-center">
            Upgrade your plan to create more shops under the same account, or delete an unused shop.
          </Text>
        </View>

        <View className="overflow-hidden rounded-2xl border border-border bg-card">
          {TIERS.map((tier, idx) => (
            <View
              key={tier.name}
              className={`flex-row items-center justify-between px-4 py-2.5 ${
                idx > 0 ? 'border-t border-border/50' : ''
              }`}>
              <Text size="p2" className="font-semibold text-foreground">
                {tier.name}
              </Text>
              <Text size="p2" variant="primary" className="font-bold">
                {tier.count}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2">
          <Button variant="highlight" label="View Upgrade Plans" onPress={onUpgrade} />
          <Button variant="outline" label="Maybe Later" onPress={onClose} />
        </View>
      </View>
    </KeyboardSheet>
  );
};
