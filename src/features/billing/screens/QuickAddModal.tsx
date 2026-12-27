import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useCartStore } from '@/core/store/cart.store';
import type { BusinessType } from '@/types/pos';
import { cn } from '@/utils/cn';
import { sanitizeInputText } from '@/utils/inputSanitizer';
import { formatQty } from '@/utils/money';

interface QuickPickItem {
  label: string;
  unit: string;
}

const QUICK_PICKS_BY_VERTICAL: Record<BusinessType, readonly QuickPickItem[]> = {
  kirana: [
    { label: 'Sugar', unit: 'kg' },
    { label: 'Dal', unit: 'kg' },
    { label: 'Rice', unit: 'kg' },
    { label: 'Atta', unit: 'kg' },
    { label: 'Cooking Oil', unit: 'ltr' },
  ],
  mechanic: [
    { label: 'Labour / Service', unit: 'job' },
    { label: 'Engine Oil', unit: 'ltr' },
    { label: 'Spare Part', unit: 'pcs' },
    { label: 'Bike Wash', unit: 'service' },
    { label: 'Puncture', unit: 'job' },
  ],
  autoparts: [
    { label: 'Spare Part', unit: 'pcs' },
    { label: 'Engine Oil', unit: 'ltr' },
    { label: 'Filter', unit: 'pcs' },
    { label: 'Brake Pad', unit: 'set' },
    { label: 'Fitting Charge', unit: 'job' },
  ],
  garments: [
    { label: 'Shirt', unit: 'pcs' },
    { label: 'T-Shirt', unit: 'pcs' },
    { label: 'Pant', unit: 'pcs' },
    { label: 'Alteration', unit: 'pcs' },
    { label: 'Saree', unit: 'pcs' },
  ],
  general: [
    { label: 'Custom Item', unit: 'pcs' },
    { label: 'Pack', unit: 'pack' },
    { label: 'Labour / Work', unit: 'pcs' },
    { label: 'Delivery', unit: 'pcs' },
    { label: 'Loose Item', unit: 'kg' },
  ],
};

function getQtyPresets(unit: string): readonly number[] {
  if (unit === 'kg' || unit === 'ltr' || unit === 'meter') return [0.5, 1, 2, 5];
  if (unit === 'g' || unit === 'ml') return [100, 250, 500, 1000];
  return [1, 2, 3, 5];
}

function getQtyStep(unit: string): number {
  if (unit === 'kg' || unit === 'ltr' || unit === 'meter') return 0.5;
  if (unit === 'g' || unit === 'ml') return 100;
  return 1;
}

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return parts[0];
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

interface QuickAddModalProps {
  onClose: () => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({ onClose }) => {
  const { colors } = useTheme();
  const vertical = useVerticalConfig();
  const { normalScrollStyle } = useSafeAreaPadding();
  const addQuickItem = useCartStore((s) => s.addQuickItem);

  const quickPicks = QUICK_PICKS_BY_VERTICAL[vertical.key] ?? QUICK_PICKS_BY_VERTICAL.general;
  const units = vertical.defaultUnits;

  const [name, setName] = useState('');
  const [unit, setUnit] = useState<string>(units[0] ?? 'pcs');
  const [qtyText, setQtyText] = useState('1');
  const [price, setPrice] = useState('');

  const parsedQty = useMemo(() => {
    const n = Number(qtyText);
    return Number.isFinite(n) && n > 0 ? Number(n.toFixed(3)) : 0;
  }, [qtyText]);

  const parsedPrice = useMemo(() => {
    const n = Number(price);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [price]);

  const lineTotal = useMemo(() => {
    if (parsedQty <= 0 || parsedPrice <= 0) return 0;
    return Number((parsedQty * parsedPrice).toFixed(2));
  }, [parsedPrice, parsedQty]);

  const canSubmit = parsedQty > 0 && parsedPrice > 0;
  const qtyPresets = useMemo(() => getQtyPresets(unit), [unit]);
  const qtyStep = useMemo(() => getQtyStep(unit), [unit]);

  const handleStep = (delta: number) => {
    const base = parsedQty > 0 ? parsedQty : 0;
    const next = Math.max(qtyStep, Number((base + delta).toFixed(3)));
    setQtyText(String(next));
  };

  const handleSelectUnit = (nextUnit: string) => {
    setUnit(nextUnit);
    if ((nextUnit === 'g' || nextUnit === 'ml') && parsedQty < 10) {
      setQtyText('250');
    } else if (nextUnit !== 'g' && nextUnit !== 'ml' && parsedQty >= 50) {
      setQtyText('1');
    }
  };

  const handleAdd = () => {
    if (!canSubmit) return;
    addQuickItem({
      name: name.trim() || (vertical.supportsServices ? 'Custom Part / Service' : 'Custom Item'),
      unitPrice: parsedPrice.toFixed(2),
      qty: parsedQty,
      unit,
      taxRate: '0.00',
    });
    onClose();
  };

  const headerTitle =
    vertical.key === 'mechanic' || vertical.key === 'autoparts'
      ? 'Quick Add Part / Job'
      : 'Quick Add Item';
  const headerSubtitle =
    vertical.key === 'mechanic' || vertical.key === 'autoparts'
      ? 'Labour, service or part without barcode'
      : vertical.supportsLooseItems
        ? 'Loose or custom item without barcode'
        : 'Custom item not saved in stock';

  return (
    <ScreenContainer>
      <Header title={headerTitle} subtitle={headerSubtitle} showBackButton />

      <ScrollView
        contentContainerStyle={normalScrollStyle}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <AppContainer className="gap-5 pt-3 pb-6">
          {/* Quick Picks tailored to the active shop vertical */}
          <View className="gap-2">
            <Text size="c1" className="font-bold uppercase tracking-wider text-muted-foreground">
              Quick Picks ({vertical.shortLabel})
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {quickPicks.map((pick) => {
                const active = name.trim().toLowerCase() === pick.label.toLowerCase();
                return (
                  <Pressable
                    key={pick.label}
                    onPress={() => {
                      setName(pick.label);
                      if (units.includes(pick.unit)) {
                        handleSelectUnit(pick.unit);
                      }
                    }}
                    className={cn(
                      'rounded-full border px-3.5 py-2 active:opacity-70',
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                    )}>
                    <Text
                      size="c1"
                      className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                      {pick.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Step 1: Item Name */}
          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Item Name
            </Text>
            <Input
              value={name}
              onChangeText={(txt) =>
                setName(sanitizeInputText(txt, { maxLength: VALIDATION_LIMITS.MAX_TITLE_LENGTH }))
              }
              maxLength={VALIDATION_LIMITS.MAX_TITLE_LENGTH}
              placeholder={
                vertical.key === 'mechanic'
                  ? 'e.g. Oil Change, Clutch Wire'
                  : 'e.g. Loose Sugar, Carry Bag'
              }
            />
          </View>

          {/* Step 2: Unit & Quantity */}
          <View className="gap-3 rounded-2xl border border-border/70 bg-card p-3.5">
            <View className="gap-2">
              <Text size="l1" className="font-semibold text-foreground">
                Unit
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {units.map((u) => {
                  const active = unit === u;
                  return (
                    <Pressable
                      key={u}
                      onPress={() => handleSelectUnit(u)}
                      className={cn(
                        'min-h-9 items-center justify-center rounded-full border px-3.5 active:opacity-70',
                        active ? 'border-secondary bg-secondary' : 'border-border bg-muted'
                      )}>
                      <Text
                        size="c1"
                        className={cn(
                          'font-bold uppercase',
                          active ? 'text-white' : 'text-foreground'
                        )}>
                        {u}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-2">
              <Text size="l1" className="font-semibold text-foreground">
                Quantity ({unit})
              </Text>
              <View className="flex-row items-center gap-2.5">
                <Pressable
                  onPress={() => handleStep(-qtyStep)}
                  accessibilityLabel="Decrease quantity"
                  className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted active:opacity-70">
                  <Ionicons name="remove" size={20} color={colors.foreground} />
                </Pressable>
                <View className="flex-1">
                  <Input
                    value={qtyText}
                    onChangeText={(txt) => setQtyText(sanitizeDecimal(txt))}
                    keyboardType="decimal-pad"
                    placeholder="1"
                    className="min-h-12"
                    inputStyle={{
                      textAlign: 'center',
                      fontWeight: '700',
                      fontSize: 18,
                      fontVariant: ['tabular-nums'],
                    }}
                  />
                </View>
                <Pressable
                  onPress={() => handleStep(qtyStep)}
                  accessibilityLabel="Increase quantity"
                  className="h-12 w-12 items-center justify-center rounded-xl bg-primary active:opacity-70">
                  <Ionicons name="add" size={20} color={colors.white} />
                </Pressable>
              </View>
              <View className="flex-row flex-wrap gap-2 pt-0.5">
                {qtyPresets.map((preset) => {
                  const active = parsedQty === preset;
                  return (
                    <Pressable
                      key={preset}
                      onPress={() => setQtyText(String(preset))}
                      className={cn(
                        'min-h-9 items-center justify-center rounded-xl border px-3.5 active:opacity-70',
                        active ? 'border-primary bg-emerald-soft' : 'border-border bg-background'
                      )}>
                      <Text
                        size="c1"
                        className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                        {preset} {unit}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Step 3: Price per selected unit */}
          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Rate per {unit} (₹) *
            </Text>
            <Input
              value={price}
              onChangeText={(txt) => setPrice(sanitizeDecimal(txt))}
              keyboardType="decimal-pad"
              placeholder="0.00"
              autoFocus
              leftSlot={
                <Text size="h4" className="font-bold text-primary">
                  ₹
                </Text>
              }
              inputStyle={{ fontVariant: ['tabular-nums'], fontWeight: '700', fontSize: 22 }}
            />
          </View>

          {/* Live Total Preview + Clear Explanation */}
          <View className="rounded-2xl border border-primary/25 bg-emerald-soft px-4 py-3.5">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1">
                <Text size="c1" className="font-semibold text-primary">
                  Line Total Preview
                </Text>
                <Text size="c1" variant="muted" className="mt-0.5">
                  {parsedQty > 0 ? `${formatQty(parsedQty)} ${unit}` : `0 ${unit}`} × ₹
                  {parsedPrice > 0 ? parsedPrice.toFixed(2) : '0.00'}
                </Text>
              </View>
              <MoneyText
                amount={lineTotal.toFixed(2)}
                size="h3"
                className="font-extrabold text-primary"
              />
            </View>
            <View className="mt-2.5 flex-row items-center gap-1.5 border-t border-primary/15 pt-2">
              <Ionicons name="information-circle-outline" size={15} color={colors.primary} />
              <Text size="c1" variant="muted" className="flex-1">
                Sirf is bill me add hoga — aapke stock count se minus nahi hoga.
              </Text>
            </View>
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Pressable
          onPress={handleAdd}
          disabled={!canSubmit}
          className={cn(
            'min-h-14 flex-row items-center justify-center gap-2 rounded-2xl px-6 active:opacity-85',
            canSubmit ? 'bg-highlight' : 'bg-muted'
          )}>
          <Ionicons
            name={canSubmit ? 'add-circle-outline' : 'pricetag-outline'}
            size={20}
            color={canSubmit ? colors.highlightForeground : colors.mutedForeground}
          />
          <Text
            size="p1"
            className={cn(
              'font-bold',
              canSubmit ? 'text-highlight-foreground' : 'text-muted-foreground'
            )}>
            {canSubmit ? `Add to Bill • ₹${lineTotal.toFixed(2)}` : 'Enter Rate to Add'}
          </Text>
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
