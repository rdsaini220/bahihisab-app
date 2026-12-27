import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Switch, View } from 'react-native';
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
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useInventoryMode } from '@/core/hooks/useInventoryMode';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import {
  useBarcodeLookup,
  useCreateProduct,
  useProduct,
  useUpdateProduct,
  useUploadProductImage,
} from '@/features/products/api/useProductsApi';
import { pickProductImage } from '@/features/products/utils/pickProductImage';
import type { ItemType } from '@/types/pos';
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
  const vertical = useVerticalConfig();
  const { isBillingOnly } = useInventoryMode();
  const isEditing = Boolean(productId);

  const productQuery = useProduct(productId);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(productId ?? '');
  const uploadImage = useUploadProductImage();

  const [itemType, setItemType] = useState<ItemType>('product');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [barcode, setBarcode] = useState(initialBarcode);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lookupTrigger, setLookupTrigger] = useState(normalizeBarcode(initialBarcode) ?? '');
  const [unit, setUnit] = useState<string>(
    vertical.key === 'mechanic' ? 'pcs' : vertical.defaultUnits[0] ?? 'pcs'
  );
  const [isLoose, setIsLoose] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [taxRate, setTaxRate] = useState('0');
  const [openingStock, setOpeningStock] = useState('0');
  const [lowStockAlert, setLowStockAlert] = useState('5');
  const [metadata, setMetadata] = useState<Record<string, string>>({});
  const [catalogHitLabel, setCatalogHitLabel] = useState<string | null>(null);

  const isService = itemType === 'service';
  const barcodeLookup = useBarcodeLookup(!isEditing && !isService && lookupTrigger.length >= 4 ? lookupTrigger : '');

  useEffect(() => {
    const p = productQuery.data;
    if (!p || !isEditing) return;
    setItemType(p.item_type === 'service' ? 'service' : 'product');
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
    const metaStrings: Record<string, string> = {};
    Object.entries(p.metadata_json ?? {}).forEach(([k, v]) => {
      if (v != null && String(v).trim()) metaStrings[k] = String(v);
    });
    setMetadata(metaStrings);
  }, [isEditing, productQuery.data]);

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

  const visibleCustomFields = vertical.customFields.filter(
    (f) => !f.forItemType || f.forItemType === 'both' || f.forItemType === itemType
  );

  const canSave = name.trim().length > 0 && Number(sellingPrice) >= 0 && sellingPrice.trim() !== '';
  const isSaving = createProduct.isPending || updateProduct.isPending || uploadImage.isPending;

  const handlePickPhoto = async (source: 'camera' | 'gallery') => {
    const asset = await pickProductImage(source);
    if (!asset) return;
    try {
      const uploaded = await uploadImage.mutateAsync(asset);
      setImageUrl(uploaded.image_url);
      toast.success(
        uploaded.saved_percent > 5
          ? `Photo added (compressed ${Math.round(uploaded.saved_percent)}%)`
          : 'Photo added'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed (max 5 MB).';
      toast.error(msg);
    }
  };

  const handleSave = async () => {
    if (!canSave) return;
    const cleanMeta: Record<string, string> = {};
    Object.entries(metadata).forEach(([k, v]) => {
      const s = v.trim();
      if (s) cleanMeta[k] = s;
    });
    const payload = {
      item_type: itemType,
      name: name.trim(),
      category: category.trim() || null,
      image_url: imageUrl,
      barcode: isService ? null : normalizeBarcode(barcode) || null,
      unit: unit.trim() || (isService ? 'job' : 'pcs'),
      is_loose_item: isService ? false : isLoose,
      purchase_price: isService ? '0.00' : purchasePrice.trim() || '0.00',
      selling_price: sellingPrice.trim(),
      wholesale_price: wholesalePrice.trim() || null,
      mrp: isService ? null : mrp.trim() || null,
      tax_rate: taxRate,
      low_stock_threshold: isService ? '0.000' : lowStockAlert.trim() || '5.000',
      metadata_json: cleanMeta,
    };
    try {
      if (isEditing && productId) {
        await updateProduct.mutateAsync(payload);
      } else {
        await createProduct.mutateAsync({
          ...payload,
          opening_stock: isService ? '0.000' : openingStock.trim() || '0.000',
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
        <Header title="Edit Item" showBackButton />
        <LoadingState />
      </ScreenContainer>
    );
  }

  const headerTitle = isEditing
    ? isService ? 'Edit Service' : 'Edit Item'
    : vertical.addItemCta;

  return (
    <ScreenContainer>
      <Header title={headerTitle} subtitle={`${vertical.label} mode`} showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle} keyboardShouldPersistTaps="handled">
        <AppContainer className="gap-4 pt-4">
          {/* Product / Part vs Service / Labor Toggle */}
          {vertical.supportsServices ? (
            <View className="flex-row rounded-full border border-border bg-muted p-1">
              {([
                { key: 'product' as ItemType, label: vertical.key === 'mechanic' ? 'Spare Part / Item' : 'Product / Part', icon: 'cube-outline' as const },
                { key: 'service' as ItemType, label: 'Service / Labor', icon: 'build-outline' as const },
              ]).map((t) => {
                const active = itemType === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => {
                      setItemType(t.key);
                      setUnit(t.key === 'service' ? 'job' : vertical.defaultUnits.find((u) => u !== 'job' && u !== 'service') ?? 'pcs');
                    }}
                    className={cn(
                      'min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full',
                      active ? 'bg-secondary' : 'bg-transparent'
                    )}>
                    <Ionicons
                      name={t.icon}
                      size={15}
                      color={active ? colors.highlight : colors.mutedForeground}
                    />
                    <Text size="c1" className={cn('font-bold', active ? 'text-white' : 'text-muted-foreground')}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {isService ? (
            <View className="flex-row items-center gap-2 rounded-xl bg-info-soft px-3.5 py-2.5">
              <Ionicons name="information-circle-outline" size={18} color={colors.infoDark} />
              <Text size="c1" className="flex-1 text-foreground">
                Service/Labor items stock se minus nahi hote aur low-stock alert nahi dikhate.
              </Text>
            </View>
          ) : (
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
          )}

          {/* Compact optional product photo row (max 5 MB, auto-compressed WebP on backend) */}
          <View className="flex-row items-center gap-3 rounded-2xl border border-border/80 bg-card p-3">
            <View className="relative h-14 w-14 overflow-hidden rounded-xl border border-border bg-muted items-center justify-center">
              {uploadImage.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <Ionicons
                  name={isService ? 'build-outline' : 'image-outline'}
                  size={22}
                  color={colors.mutedForeground}
                />
              )}
              {imageUrl && !uploadImage.isPending ? (
                <Pressable
                  onPress={() => setImageUrl(null)}
                  hitSlop={6}
                  accessibilityLabel="Remove photo"
                  className="absolute right-0.5 top-0.5 h-5 w-5 items-center justify-center rounded-full bg-black/65">
                  <Ionicons name="close" size={12} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </View>
            <View className="min-w-0 flex-1 gap-1.5">
              <Text size="c1" className="font-semibold text-foreground">
                {isService ? 'Service Photo' : 'Product Photo'}{' '}
                <Text size="c1" variant="muted" className="font-normal">
                  (Optional · Max 5 MB)
                </Text>
              </Text>
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => void handlePickPhoto('camera')}
                  disabled={uploadImage.isPending}
                  className="flex-row items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 active:opacity-75">
                  <Ionicons name="camera-outline" size={14} color={colors.foreground} />
                  <Text size="c1" className="font-semibold text-foreground">
                    Camera
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handlePickPhoto('gallery')}
                  disabled={uploadImage.isPending}
                  className="flex-row items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 active:opacity-75">
                  <Ionicons name="images-outline" size={14} color={colors.foreground} />
                  <Text size="c1" className="font-semibold text-foreground">
                    Gallery
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              {isService ? 'Service Name *' : vertical.key === 'autoparts' ? 'Part Name *' : 'Item Name *'}
            </Text>
            <Input
              value={name}
              onChangeText={setName}
              placeholder={
                isService
                  ? 'e.g. Engine Oil Change / Full Service'
                  : vertical.key === 'mechanic'
                    ? 'e.g. Castrol Engine Oil 1L'
                    : vertical.key === 'autoparts'
                      ? 'e.g. Brake Shoe Set (Hero)'
                      : vertical.key === 'garments'
                        ? 'e.g. Cotton Slim Shirt'
                        : 'e.g. Aashirvaad Atta 5kg'
              }
            />
          </View>

          <View className="flex-row gap-3">
            {!isService && (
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
            )}
            <View className="flex-1 gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                {isService ? 'Service Charge (₹) *' : 'Sell Price (₹) *'}
              </Text>
              <Input
                value={sellingPrice}
                onChangeText={setSellingPrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
            </View>
            {!isService && (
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
            )}
          </View>

          {/* Dynamic Unit Chips */}
          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Unit
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {vertical.defaultUnits.map((u) => {
                const active = unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => setUnit(u)}
                    className={cn(
                      'min-h-10 items-center justify-center rounded-full border px-3.5 active:opacity-75',
                      active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                    )}>
                    <Text size="c1" className={cn('font-bold uppercase', active ? 'text-white' : 'text-foreground')}>
                      {u}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {!isService && (
            <View className="gap-1.5">
              <Text size="l1" className="font-semibold text-foreground">
                Wholesale Price (₹) <Text size="c1" variant="muted">(Optional)</Text>
              </Text>
              <Input
                value={wholesalePrice}
                onChangeText={setWholesalePrice}
                keyboardType="decimal-pad"
                placeholder="Wholesale rate (optional)"
              />
            </View>
          )}

          {/* Vertical-Specific Custom Fields (Garments / Auto Parts / Mechanic / Kirana) */}
          {visibleCustomFields.length > 0 && (
            <View className="gap-3 rounded-2xl border border-border bg-card p-3.5">
              <Text size="c1" className="font-bold uppercase text-primary">
                {vertical.shortLabel} Details
              </Text>
              {visibleCustomFields.map((field) => (
                <View key={field.key} className="gap-1">
                  <Text size="c1" variant="muted" className="font-semibold">
                    {field.label}
                  </Text>
                  <Input
                    value={metadata[field.key] ?? ''}
                    onChangeText={(txt) => setMetadata((prev) => ({ ...prev, [field.key]: txt }))}
                    placeholder={field.placeholder}
                    keyboardType={field.type === 'number' ? 'decimal-pad' : 'default'}
                  />
                </View>
              ))}
            </View>
          )}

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

          {!isService && (
            <>
              {!isBillingOnly ? (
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
              ) : null}

              {vertical.supportsLooseItems && (
                <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-3.5">
                  <View className="flex-1 pr-3">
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
              )}
            </>
          )}
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Button
          variant="highlight"
          label={isSaving ? 'Saving...' : isEditing ? 'Update' : isService ? 'Save Service' : 'Save Item'}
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
