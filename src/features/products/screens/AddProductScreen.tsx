import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useCreateProduct } from '@/features/products/api/useProductsApi';
import { normalizeBarcode } from '@/utils/barcode';
import { cn } from '@/utils/cn';

const GST_SLABS = ['0', '5', '12', '18', '28'];

interface AddProductScreenProps {
  initialBarcode?: string;
  onSaved: () => void;
}

export const AddProductScreen: React.FC<AddProductScreenProps> = ({
  initialBarcode = '',
  onSaved,
}) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const createProduct = useCreateProduct();

  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState(initialBarcode);
  const [unit, setUnit] = useState(activeShop?.business_type === 'kirana' ? 'kg' : 'pcs');
  const [isLoose, setIsLoose] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [taxRate, setTaxRate] = useState('0');
  const [openingStock, setOpeningStock] = useState('0');
  const [lowStockAlert, setLowStockAlert] = useState('5');

  const canSave = name.trim().length > 0 && Number(sellingPrice) >= 0 && sellingPrice.trim() !== '';

  const handleSave = async () => {
    if (!canSave) return;
    try {
      await createProduct.mutateAsync({
        name: name.trim(),
        barcode: normalizeBarcode(barcode) || null,
        unit: unit.trim() || 'pcs',
        is_loose_item: isLoose,
        purchase_price: purchasePrice.trim() || '0.00',
        selling_price: sellingPrice.trim(),
        tax_rate: taxRate,
        opening_stock: openingStock.trim() || '0.000',
        low_stock_threshold: lowStockAlert.trim() || '5.000',
      });
      onSaved();
    } catch {
      // Handled by hook toast
    }
  };

  const inputClass = 'min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground';
  const placeholderColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  return (
    <ScreenContainer>
      <Header title="Add Product" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-4 pt-2">
          <View className="self-start rounded-full bg-primary/10 px-3 py-1">
            <Text size="c1" variant="primary" className="font-bold capitalize">
              {activeShop?.business_type ?? 'general'} mode
            </Text>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Product Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aashirvaad Atta 5kg"
              placeholderTextColor={placeholderColor}
              className={inputClass}
            />
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Barcode (Optional)
            </Text>
            <TextInput
              value={barcode}
              onChangeText={setBarcode}
              placeholder="8901234567890"
              placeholderTextColor={placeholderColor}
              className={inputClass}
            />
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Buy Price (₹)
              </Text>
              <TextInput
                value={purchasePrice}
                onChangeText={setPurchasePrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Sell Price (₹) *
              </Text>
              <TextInput
                value={sellingPrice}
                onChangeText={setSellingPrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              GST Rate (%)
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {GST_SLABS.map((slab) => {
                const active = taxRate === slab;
                return (
                  <Pressable
                    key={slab}
                    onPress={() => setTaxRate(slab)}
                    className={cn(
                      'min-h-10 min-w-14 items-center justify-center rounded-xl border px-3 active:opacity-70',
                      active ? 'border-primary bg-primary/10' : 'border-border bg-card'
                    )}>
                    <Text
                      size="p2"
                      className={cn('font-semibold', active ? 'text-primary' : 'text-foreground')}
                      style={{ fontVariant: ['tabular-nums'] }}>
                      {slab}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Opening Stock
              </Text>
              <TextInput
                value={openingStock}
                onChangeText={setOpeningStock}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Low Stock Alert
              </Text>
              <TextInput
                value={lowStockAlert}
                onChangeText={setLowStockAlert}
                keyboardType="decimal-pad"
                placeholder="5"
                placeholderTextColor={placeholderColor}
                className={inputClass}
              />
            </View>
          </View>

          <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-3.5">
            <View>
              <Text size="p2" className="font-semibold text-foreground">
                Loose / Weight Item
              </Text>
              <Text size="c1" variant="muted">
                Allows decimal quantities (e.g. 0.500 kg)
              </Text>
            </View>
            <Switch value={isLoose} onValueChange={(v) => { setIsLoose(v); setUnit(v ? 'kg' : 'pcs'); }} />
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          label="Save Product"
          onPress={handleSave}
          loading={createProduct.isPending}
          disabled={!canSave}
        />
      </ScreenFooter>
    </ScreenContainer>
  );
};
