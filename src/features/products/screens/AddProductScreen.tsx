import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BarcodeScannerModal } from '@/components/pos/BarcodeScannerModal';
import { toast } from '@/components/primitives/toast';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import {
  useBarcodeLookup,
  useCreateProduct,
  useProduct,
  useUpdateProduct,
} from '@/features/products/api/useProductsApi';
import { normalizeBarcode } from '@/utils/barcode';
import { cn } from '@/utils/cn';

const GST_SLABS = ['0', '5', '12', '18', '28'];

interface AddProductScreenProps {
  productId?: string;
  initialBarcode?: string;
  onSaved: () => void;
}

export const AddProductScreen: React.FC<AddProductScreenProps> = ({
  productId,
  initialBarcode = '',
  onSaved,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const isEditing = Boolean(productId);

  const productQuery = useProduct(productId);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(productId ?? '');

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [barcode, setBarcode] = useState(initialBarcode);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lookupTrigger, setLookupTrigger] = useState(normalizeBarcode(initialBarcode) ?? '');
  const [unit, setUnit] = useState(activeShop?.business_type === 'kirana' ? 'kg' : 'pcs');
  const [isLoose, setIsLoose] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [taxRate, setTaxRate] = useState('0');
  const [openingStock, setOpeningStock] = useState('0');
  const [lowStockAlert, setLowStockAlert] = useState('5');
  const [catalogHitLabel, setCatalogHitLabel] = useState<string | null>(null);

  const barcodeLookup = useBarcodeLookup(!isEditing && lookupTrigger.length >= 4 ? lookupTrigger : '');

  // Prefill fields in Edit Mode
  useEffect(() => {
    const p = productQuery.data;
    if (!p || !isEditing) return;
    setName(p.name);
    setCategory(p.category ?? '');
    setImageUrl(p.image_url ?? null);
    setBarcode(p.barcode ?? '');
    setUnit(p.unit ?? 'pcs');
    setIsLoose(Boolean(p.is_loose_item));
    setPurchasePrice(p.purchase_price ?? '');
    setSellingPrice(p.selling_price ?? '');
    setWholesalePrice(p.wholesale_price ?? '');
    setMrp(p.mrp ?? '');
    setTaxRate(String(Number(p.tax_rate ?? 0)));
    setLowStockAlert(p.low_stock_threshold ?? '5');
  }, [isEditing, productQuery.data]);

  // Auto-fill from global catalog lookup when adding a new product
  useEffect(() => {
    const res = barcodeLookup.data;
    if (!res || isEditing) return;
    if (res.source === 'shop' && res.product) {
      toast.info(`"${res.product.name}" already exists in your shop.`);
      setCatalogHitLabel(`Already in shop: ${res.product.name}`);
      return;
    }
    if (res.source === 'global_catalog' && res.suggestion) {
      const s = res.suggestion;
      if (!name.trim()) setName(s.name);
      if (!category.trim() && s.category) setCategory(s.category);
      if (!imageUrl && s.image_url) setImageUrl(s.image_url);
      if (!mrp.trim() && s.mrp) {
        setMrp(s.mrp);
        if (!sellingPrice.trim()) setSellingPrice(s.mrp);
      }
      if (s.unit) setUnit(s.unit);
      setCatalogHitLabel(`Auto-filled: ${s.name}`);
      toast.success('Basic details auto-filled from barcode!');
    }
  }, [barcodeLookup.data, category, imageUrl, isEditing, mrp, name, sellingPrice]);

  const canSave = name.trim().length > 0 && Number(sellingPrice) >= 0 && sellingPrice.trim() !== '';
  const isSaving = createProduct.isPending || updateProduct.isPending;

  const handleSave = async () => {
    if (!canSave) return;
    const payload = {
      name: name.trim(),
      category: category.trim() || null,
      image_url: imageUrl,
      barcode: normalizeBarcode(barcode) || null,
      unit: unit.trim() || 'pcs',
      is_loose_item: isLoose,
      purchase_price: purchasePrice.trim() || '0.00',
      selling_price: sellingPrice.trim(),
      wholesale_price: wholesalePrice.trim() || null,
      mrp: mrp.trim() || null,
      tax_rate: taxRate,
      low_stock_threshold: lowStockAlert.trim() || '5.000',
    };
    try {
      if (isEditing && productId) {
        await updateProduct.mutateAsync(payload);
      } else {
        await createProduct.mutateAsync({
          ...payload,
          opening_stock: openingStock.trim() || '0.000',
        });
      }
      onSaved();
    } catch {
      // Handled by hook toast
    }
  };

  if (isEditing && productQuery.isLoading) {
    return (
      <ScreenContainer>
        <Header title="Edit Product" showBackButton />
        <LoadingState />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header title={isEditing ? 'Edit Product' : 'Add Product'} showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-4 pt-2">
          <View className="self-start rounded-full bg-emerald-soft px-3 py-1">
            <Text size="c1" variant="primary" className="font-bold capitalize">
              {activeShop?.business_type ?? 'general'} mode
            </Text>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Barcode (Optional)
            </Text>
            <View className="flex-row items-center gap-2">
              <View className="flex-1">
                <Input
                  value={barcode}
                  onChangeText={setBarcode}
                  placeholder="8901234567890"
                  rightIcon="barcode-outline"
                  onRightIconPress={() => setScannerOpen(true)}
                />
              </View>
              {!isEditing && (
                <Pressable
                  onPress={() => {
                    const clean = normalizeBarcode(barcode);
                    if (!clean || clean.length < 4) {
                      toast.info('Enter at least 4 digits to search catalog.');
                      return;
                    }
                    setCatalogHitLabel(null);
                    setLookupTrigger(clean);
                  }}
                  className="min-h-13 flex-row items-center gap-1 rounded-2xl bg-secondary px-4 active:opacity-80">
                  <Ionicons name="search-outline" size={16} color={colors.highlight} />
                  <Text size="c1" className="font-bold text-white">
                    {barcodeLookup.isFetching ? '...' : 'Auto'}
                  </Text>
                </Pressable>
              )}
            </View>
            {catalogHitLabel && (
              <View className="mt-1 self-start rounded-lg bg-emerald-soft px-2.5 py-1">
                <Text size="c1" className="font-semibold text-success-dark">
                  {catalogHitLabel}
                </Text>
              </View>
            )}
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Product Name *
            </Text>
            <Input
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aashirvaad Atta 5kg"
            />
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Buy Price (₹)
              </Text>
              <Input
                value={purchasePrice}
                onChangeText={setPurchasePrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Sell Price (₹) *
              </Text>
              <Input
                value={sellingPrice}
                onChangeText={setSellingPrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                MRP (₹)
              </Text>
              <Input
                value={mrp}
                onChangeText={setMrp}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Wholesale Price (₹) <Text size="c1" variant="muted">(Optional — 2-Tier Pricing)</Text>
            </Text>
            <Input
              value={wholesalePrice}
              onChangeText={setWholesalePrice}
              keyboardType="decimal-pad"
              placeholder="Auto-used when Wholesale toggle is ON"
            />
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
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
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
            {!isEditing && (
              <View className="flex-1 gap-1.5">
                <Text size="l1" className="font-semibold text-foreground">
                  Opening Stock
                </Text>
                <Input
                  value={openingStock}
                  onChangeText={setOpeningStock}
                  keyboardType="decimal-pad"
                  placeholder="0"
                />
              </View>
            )}
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Low Stock Alert
              </Text>
              <Input
                value={lowStockAlert}
                onChangeText={setLowStockAlert}
                keyboardType="decimal-pad"
                placeholder="5"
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
            <Switch
              value={isLoose}
              onValueChange={(v) => {
                setIsLoose(v);
                setUnit(v ? 'kg' : 'pcs');
              }}
              trackColor={{ false: colors.muted, true: colors.primary }}
            />
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          variant="highlight"
          label={isSaving ? 'Saving...' : isEditing ? 'Update Product' : 'Save Product'}
          loading={isSaving}
          disabled={!canSave || isSaving}
          onPress={handleSave}
        />
      </ScreenFooter>

      <BarcodeScannerModal
        visible={scannerOpen}
        title="Scan Product Barcode"
        onClose={() => setScannerOpen(false)}
        onBarcodeDetected={(code) => {
          setBarcode(code);
          if (!isEditing) {
            setCatalogHitLabel(null);
            setLookupTrigger(code);
          }
        }}
      />
    </ScreenContainer>
  );
};
