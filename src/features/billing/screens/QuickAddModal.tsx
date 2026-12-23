import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useCartStore } from '@/core/store/cart.store';
import { cn } from '@/utils/cn';

const POPULAR_CHIPS = ['Sugar', 'Dal', 'Rice', 'Atta', 'Loose Item'];
const QTY_PILLS: Array<{ label: string; qty: number; unit: string }> = [
  { label: '0.5 kg', qty: 0.5, unit: 'kg' },
  { label: '1 kg', qty: 1, unit: 'kg' },
  { label: '1 pcs', qty: 1, unit: 'pcs' },
  { label: '2', qty: 2, unit: 'pcs' },
  { label: '5', qty: 5, unit: 'pcs' },
];

interface QuickAddModalProps {
  onClose: () => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({ onClose }) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const addQuickItem = useCartStore((s) => s.addQuickItem);

  const [name, setName] = useState('Loose Item');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('pcs');

  const canSubmit = Number(price) > 0;

  const handleAdd = () => {
    if (!canSubmit) return;
    addQuickItem({
      name: name.trim() || 'Loose Item',
      unitPrice: Number(price).toFixed(2),
      qty,
      unit,
      taxRate: '0.00',
    });
    onClose();
  };

  return (
    <ScreenContainer>
      <Header title="Quick Add Loose Item" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-5 pt-3">
          <View className="flex-row flex-wrap gap-2">
            {POPULAR_CHIPS.map((chip) => {
              const active = name === chip;
              return (
                <Pressable
                  key={chip}
                  onPress={() => setName(chip)}
                  className={cn(
                    'rounded-full border px-3.5 py-2 active:opacity-70',
                    active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                  )}>
                  <Text
                    size="p2"
                    className={cn('font-semibold', active ? 'text-primary' : 'text-foreground')}>
                    {chip}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Price per unit (₹) *
            </Text>
            <View className="min-h-16 flex-row items-center rounded-2xl border border-border bg-muted px-4">
              <Text size="h3" className="mr-2 font-bold text-primary">
                ₹
              </Text>
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                autoFocus
                className="flex-1 text-2xl font-bold text-foreground"
                style={{ fontVariant: ['tabular-nums'] }}
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Item Name
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Loose Sugar"
              placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
              className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
            />
          </View>

          <View className="gap-2">
            <Text size="l1" className="font-semibold text-foreground">
              Quantity
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {QTY_PILLS.map((p) => {
                const active = qty === p.qty && unit === p.unit;
                return (
                  <Pressable
                    key={p.label}
                    onPress={() => {
                      setQty(p.qty);
                      setUnit(p.unit);
                    }}
                    className={cn(
                      'min-h-11 items-center justify-center rounded-xl border px-4 active:opacity-70',
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                    )}>
                    <Text
                      size="p2"
                      className={cn('font-semibold', active ? 'text-primary' : 'text-foreground')}>
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Pressable
          onPress={handleAdd}
          disabled={!canSubmit}
          className={`min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80 ${
            !canSubmit ? 'opacity-50' : ''
          }`}>
          <Text size="p1" className="font-bold text-highlight-foreground">
            Add to Bill
          </Text>
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
