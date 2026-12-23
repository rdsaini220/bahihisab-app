import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useProducts } from '@/features/products/api/useProductsApi';
import { useCreateWasteLog } from '@/features/waste/api/useWasteApi';
import type { Product, WasteReason } from '@/types/pos';
import { cn } from '@/utils/cn';
import { calculateWasteLoss } from '@/utils/money';

const REASONS: Array<{ key: WasteReason; label: string }> = [
  { key: 'expired', label: 'Expired' },
  { key: 'damaged', label: 'Damaged' },
  { key: 'leaked', label: 'Leaked / Spoiled' },
  { key: 'theft', label: 'Theft / Missing' },
  { key: 'other', label: 'Other' },
];

interface WasteEntryScreenProps {
  productId: string;
  productName: string;
  unitCost: string;
  onSaved: () => void;
}

export const WasteEntryScreen: React.FC<WasteEntryScreenProps> = ({
  productId: initialProductId,
  productName: initialProductName,
  unitCost: initialUnitCost,
  onSaved,
}) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const createWaste = useCreateWasteLog();

  const [selectedId, setSelectedId] = useState(initialProductId);
  const [selectedName, setSelectedName] = useState(initialProductName);
  const [selectedCost, setSelectedCost] = useState(initialUnitCost);
  const [search, setSearch] = useState('');

  const [reason, setReason] = useState<WasteReason>('damaged');
  const [qty, setQty] = useState('1');
  const [note, setNote] = useState('');

  const needsPicker = !selectedId;
  const productsQuery = useProducts(
    needsPicker ? { search: search.trim() || undefined } : undefined
  );
  const pickerItems = useMemo<Product[]>(
    () => (productsQuery.data?.items ?? []).slice(0, 8),
    [productsQuery.data?.items]
  );

  const estimatedLoss = calculateWasteLoss(qty, selectedCost);
  const canSubmit = Boolean(selectedId) && Number(qty) > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    try {
      await createWaste.mutateAsync({
        product_id: selectedId,
        qty: qty.trim(),
        reason,
        note: note.trim() || null,
      });
      onSaved();
    } catch {
      // Handled by hook toast
    }
  };

  return (
    <ScreenContainer>
      <Header title="Record Waste / Damage" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-5 pt-3">
          {!selectedId ? (
            <View className="gap-3">
              <Text size="l1" className="font-semibold text-foreground">
                Select Product *
              </Text>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search product name or barcode..."
                placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
              />
              <View className="gap-2">
                {pickerItems.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => {
                      setSelectedId(p.id);
                      setSelectedName(p.name);
                      setSelectedCost(p.purchase_price || p.selling_price);
                    }}
                    className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-3.5 active:opacity-75">
                    <View className="flex-1 pr-3">
                      <Text size="p2" className="font-semibold text-foreground" numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text size="c1" variant="muted">
                        Stock: {p.stock_qty} {p.unit}
                      </Text>
                    </View>
                    <MoneyText
                      amount={p.purchase_price || p.selling_price}
                      size="p2"
                      className="font-bold text-foreground"
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-4">
              <View className="flex-1 pr-3">
                <Text size="s2" className="font-bold text-foreground">
                  {selectedName}
                </Text>
                <View className="mt-1 flex-row items-center gap-1">
                  <Text size="c1" variant="muted">
                    Unit cost:
                  </Text>
                  <MoneyText amount={selectedCost} size="c1" variant="muted" />
                </View>
              </View>
              <Pressable
                onPress={() => setSelectedId('')}
                className="flex-row items-center gap-1 rounded-full bg-muted px-3 py-1.5 active:opacity-70">
                <Ionicons name="swap-horizontal" size={14} color={colors.foreground} />
                <Text size="c1" className="font-semibold text-foreground">
                  Change
                </Text>
              </Pressable>
            </View>
          )}

          <View className="gap-2">
            <Text size="l1" className="font-semibold text-foreground">
              Reason
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {REASONS.map((r) => {
                const active = reason === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setReason(r.key)}
                    className={cn(
                      'min-h-11 items-center justify-center rounded-xl border px-3.5 active:opacity-70',
                      active ? 'border-error bg-error-soft' : 'border-border bg-card'
                    )}>
                    <Text
                      size="p2"
                      className={cn('font-semibold', active ? 'text-error' : 'text-foreground')}>
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Quantity Lost
            </Text>
            <TextInput
              value={qty}
              onChangeText={setQty}
              keyboardType="decimal-pad"
              placeholder="1"
              placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
              className="min-h-14 rounded-2xl border border-border bg-muted px-4 text-xl font-bold text-foreground"
              style={{ fontVariant: ['tabular-nums'] }}
            />
          </View>

          <View className="flex-row items-center justify-between rounded-2xl border border-error/30 bg-error-soft p-4">
            <Text size="p2" className="font-semibold text-foreground">
              Estimated Stock Loss
            </Text>
            <MoneyText amount={estimatedLoss} size="s1" variant="error" className="font-bold" />
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Remark (Optional)
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Short note about damage or loss..."
              placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
              className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
            />
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          variant="danger"
          label="Deduct from Stock"
          onPress={handleSubmit}
          loading={createWaste.isPending}
          disabled={!canSubmit}
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
