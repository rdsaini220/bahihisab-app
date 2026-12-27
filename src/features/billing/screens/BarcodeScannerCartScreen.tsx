import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { PRODUCT_BARCODE_TYPES } from '@/components/pos/BarcodeScannerModal';
import { MoneyText } from '@/components/pos/MoneyText';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useSearchQuery } from '@/core/hooks/useDebounce';
import { useInventoryMode } from '@/core/hooks/useInventoryMode';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { useCartStore } from '@/core/store/cart.store';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useShopStore } from '@/core/store/shop.store';
import { useCreateInvoice } from '@/features/billing/api/useBillingApi';
import { VehicleDetailsSheet } from '@/features/billing/components/VehicleDetailsSheet';
import type { ProductListResponse } from '@/features/products/api/useProductsApi';
import type { ApiResponse } from '@/types/common';
import type { CartItem, Product } from '@/types/pos';
import { cn } from '@/utils/cn';
import { scanBarcodeFromGalleryImage } from '@/utils/mlKitBarcode';
import { formatQty } from '@/utils/money';
import { classifyScannedCode } from '@/utils/scannerClassifier';

interface BarcodeLookupPayload {
  source: 'shop' | 'global_catalog';
  product?: Product | null;
  suggestion?: {
    barcode: string;
    name: string;
  } | null;
}

const CartLineRow = memo<{
  item: CartItem;
  onInc: (key: string) => void;
  onDec: (key: string) => void;
}>(({ item, onInc, onDec }) => {
  const { colors } = useTheme();
  const lineTotal = (Number(item.unitPrice) * item.qty).toFixed(2);
  const isCustom = !item.productId;
  const willDelete = item.qty <= 1;

  return (
    <View className="mb-2.5 flex-row items-center justify-between gap-2 rounded-2xl border border-border/70 bg-card p-3">
      <View className="min-w-0 flex-1 pr-1">
        <View className="flex-row items-center gap-1.5">
          <Text size="p2" numberOfLines={1} className="shrink font-bold text-foreground">
            {item.name}
          </Text>
          {isCustom ? (
            <View className="rounded-md bg-emerald-soft px-1.5 py-0.5">
              <Text size="c1" className="text-[10px] font-bold text-primary">
                Quick
              </Text>
            </View>
          ) : null}
        </View>
        <View className="mt-0.5 flex-row items-center gap-1.5">
          <MoneyText amount={item.unitPrice} size="c1" variant="muted" />
          <Text size="c1" variant="muted">
            / {item.unit}
          </Text>
          <Text size="c1" variant="muted">
            •
          </Text>
          <MoneyText amount={lineTotal} size="c1" className="font-bold text-primary" />
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => onDec(item.key)}
          accessibilityLabel={willDelete ? 'Remove item' : 'Decrease quantity'}
          style={
            willDelete
              ? { backgroundColor: colors.errorSoft, borderColor: 'rgba(247, 85, 85, 0.35)' }
              : undefined
          }
          className={cn(
            'h-9 w-9 items-center justify-center rounded-xl border active:opacity-70',
            !willDelete && 'border-border bg-muted'
          )}>
          {willDelete ? (
            <Ionicons name="trash-outline" size={16} color={colors.error} />
          ) : (
            <Ionicons name="remove" size={18} color={colors.foreground} />
          )}
        </Pressable>
        <Text
          size="p2"
          className="min-w-9 text-center font-bold text-foreground"
          style={{ fontVariant: ['tabular-nums'] }}>
          {formatQty(item.qty)}
        </Text>
        <Pressable
          onPress={() => onInc(item.key)}
          accessibilityLabel="Increase quantity"
          className="h-9 w-9 items-center justify-center rounded-xl bg-primary active:opacity-70">
          <Ionicons name="add" size={18} color={colors.white} />
        </Pressable>
      </View>
    </View>
  );
});

CartLineRow.displayName = 'CartLineRow';

interface BarcodeScannerCartScreenProps {
  onBack: () => void;
  onOpenQuickAdd: () => void;
  onCheckoutCreated: (invoiceId: string) => void;
  onAddProductWithBarcode?: (barcode: string) => void;
  onOpenSupplierQr?: () => void;
}

function generateClientSyncId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const BarcodeScannerCartScreen: React.FC<BarcodeScannerCartScreenProps> = ({
  onBack,
  onOpenQuickAdd,
  onCheckoutCreated,
  onAddProductWithBarcode,
  onOpenSupplierQr,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const vertical = useVerticalConfig();
  const { isBillingOnly, isFlexible, allowNegativeStock } = useInventoryMode();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [vehicleSheetOpen, setVehicleSheetOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lastToast, setLastToast] = useState<string | null>(null);
  const [missingBarcode, setMissingBarcode] = useState<{
    barcode: string;
    suggestedName?: string;
  } | null>(null);
  const scanLockRef = useRef<number>(0);

  const activeShop = useShopStore((s) => s.activeShop);
  const items = useCartStore((s) => s.items);
  const paymentMode = useCartStore((s) => s.paymentMode);
  const priceTier = useCartStore((s) => s.priceTier);
  const billDiscountAmount = useCartStore((s) => s.billDiscountAmount);
  const vehicleInfo = useCartStore((s) => s.vehicleInfo);
  const setVehicleInfo = useCartStore((s) => s.setVehicleInfo);
  const addProduct = useCartStore((s) => s.addProduct);
  const incrementQty = useCartStore((s) => s.incrementQty);
  const decrementQty = useCartStore((s) => s.decrementQty);
  const setPriceTier = useCartStore((s) => s.setPriceTier);
  const getSummary = useCartStore((s) => s.getSummary);
  const clearCart = useCartStore((s) => s.clearCart);
  const enqueueInvoice = useOfflineQueueStore((s) => s.enqueueInvoice);
  const createInvoice = useCreateInvoice();

  const debouncedQuery = useSearchQuery(manualCode, 300, 3);
  const isLikelyBarcode = useMemo(
    () => /^\d{6,}$/.test(debouncedQuery.trim()),
    [debouncedQuery]
  );

  const { data: searchResults, isFetching: isSearching } = useAppQuery<ProductListResponse>({
    queryKey: ['billing-quick-search', activeShop?.id ?? '', debouncedQuery],
    endpoint: '/products',
    apiOptions: { params: { search: debouncedQuery, limit: 6 } },
    policy: 'list',
    queryOptions: {
      enabled: Boolean(activeShop?.id) && debouncedQuery.length >= 3 && !isLikelyBarcode,
    },
  });

  const handleAddSearchedProduct = useCallback(
    (product: Product) => {
      addProduct(product, 1);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLastToast(`Added: ${product.name} (+1)`);
      setTimeout(() => setLastToast(null), 1800);
      setManualCode('');
    },
    [addProduct]
  );

  const handleLookupAndAdd = useCallback(
    async (rawCode: string) => {
      const trimmed = rawCode.trim();
      if (!trimmed) return;

      const classified = classifyScannedCode(trimmed);

      if (classified.kind === 'smart_invoice_qr') {
        if (onOpenSupplierQr) {
          toast.info('Smart Invoice QR detected — opening Supplier Import.');
          onOpenSupplierQr();
        } else {
          toast.info('This is a Smart Invoice QR — open Scan Supplier QR to import it.');
        }
        return;
      }

      if (classified.kind === 'upi_qr') {
        toast.info('UPI payment QR detected — scan a product barcode.');
        return;
      }

      if (classified.kind !== 'product_barcode') {
        return;
      }

      const code = classified.barcode;
      setMissingBarcode(null);

      try {
        const res = await httpClient.get<ApiResponse<BarcodeLookupPayload>>(
          `/products/barcode/${encodeURIComponent(code)}`
        );
        const payload = res.data.data;
        if (payload?.source === 'shop' && payload.product) {
          addProduct(payload.product, 1);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setLastToast(`Added: ${payload.product.name} (+1)`);
          setTimeout(() => setLastToast(null), 1800);
          return;
        }
        if (payload?.source === 'global_catalog' && payload.suggestion) {
          setMissingBarcode({ barcode: code, suggestedName: payload.suggestion.name });
          toast.info(`Found "${payload.suggestion.name}" — tap Add Product to save.`);
          return;
        }
        setMissingBarcode({ barcode: code });
        toast.info(`Not in stock yet (${code}) — tap Add Product to save.`);
      } catch {
        setMissingBarcode({ barcode: code });
        toast.info(`Product not found for ${code} — tap Add Product.`);
      }
    },
    [addProduct, onOpenSupplierQr]
  );

  const handleBarCodeScanned = useCallback(
    ({ data }: { data: string }) => {
      const now = Date.now();
      if (now - scanLockRef.current < 1200) return;
      scanLockRef.current = now;
      void handleLookupAndAdd(data);
    },
    [handleLookupAndAdd]
  );

  const handleGalleryScan = useCallback(async () => {
    try {
      const detected = await scanBarcodeFromGalleryImage();
      if (detected === null) return;
      if (detected.length === 0) {
        toast.info('No barcode found in the selected photo.');
        return;
      }
      await handleLookupAndAdd(detected[0].value);
    } catch {
      toast.error('Gallery scan requires a rebuilt app (npm run dev:android).');
    }
  }, [handleLookupAndAdd]);

  const handleGenerateBill = async (docType: 'bill' | 'estimate' = 'bill') => {
    if (items.length === 0) return;
    const syncId = generateClientSyncId();
    const payload = {
      client_sync_id: syncId,
      payment_mode: paymentMode,
      doc_type: docType,
      price_tier: priceTier,
      allow_negative_stock: allowNegativeStock,
      bill_discount_amount: billDiscountAmount,
      vehicle_info: vehicleInfo ?? undefined,
      items: items.map((it) => ({
        product_id: it.productId,
        batch_id: it.batchId ?? null,
        name: it.productId ? undefined : it.name,
        unit: it.unit,
        qty: String(it.qty),
        unit_price: it.unitPrice,
        discount_amount: it.discountAmount,
        tax_rate: it.taxRate,
        inclusive_tax: it.inclusiveTax,
      })),
    };

    try {
      const inv = await createInvoice.mutateAsync(payload);
      clearCart();
      if (docType === 'estimate') {
        toast.success(t('billing.quoteSavedToast', { number: inv.invoice_number }));
        onBack();
      } else {
        onCheckoutCreated(inv.id);
      }
    } catch (err) {
      const httpStatus = (err as { status?: number; response?: { status?: number } })?.status
        ?? (err as { response?: { status?: number } })?.response?.status;
      const isClientError = typeof httpStatus === 'number' && httpStatus >= 400 && httpStatus < 500;
      if (isClientError) {
        return;
      }
      if (activeShop?.id && docType === 'bill') {
        enqueueInvoice(activeShop.id, syncId, payload);
        clearCart();
        toast.info('Saved offline — will sync automatically when online.');
        onBack();
      }
    }
  };

  const summary = getSummary();
  const hasManualText = manualCode.trim().length > 0;
  const showSearchDropdown = debouncedQuery.length >= 3 && !isLikelyBarcode;
  const foundProducts = searchResults?.items ?? [];
  const quickAddHint =
    vertical.key === 'mechanic' || vertical.key === 'autoparts'
      ? 'Labour, service or part without barcode'
      : vertical.supportsLooseItems
        ? 'Loose items (sugar, dal, oil) or custom item'
        : 'Add any custom item without barcode';

  return (
    <ScreenContainer includeSafeArea statusBarStyle="light">
      {/* Top Camera Viewfinder */}
      <View className="relative h-52 w-full bg-secondary">
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            enableTorch={torch}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{ barcodeTypes: [...PRODUCT_BARCODE_TYPES] }}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-2.5 px-6">
            <Ionicons name="camera-outline" size={32} color={colors.white} />
            <Text size="p2" className="text-center text-white">
              Camera band hai — barcode scan karne ke liye allow karein
            </Text>
            <Button label="Allow Camera" onPress={() => void requestPermission()} />
          </View>
        )}

        {/* #A3E635 L-Shaped Scanner Brackets */}
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="h-28 w-52">
            <View className="absolute left-0 top-0 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-highlight" />
            <View className="absolute right-0 top-0 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-highlight" />
            <View className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-highlight" />
            <View className="absolute bottom-0 right-0 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-highlight" />
          </View>
        </View>

        {/* Top Bar Controls */}
        <View className="absolute left-4 right-4 top-3 flex-row items-center justify-between">
          <Pressable
            onPress={onBack}
            accessibilityLabel="Go back"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', borderColor: 'rgba(255, 255, 255, 0.2)', borderWidth: 1 }}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Ionicons name="arrow-back" size={20} color={colors.white} />
          </Pressable>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void handleGalleryScan()}
              style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', borderColor: 'rgba(255, 255, 255, 0.2)', borderWidth: 1 }}
              className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
              accessibilityLabel="Scan barcode from gallery photo">
              <Ionicons name="image-outline" size={20} color={colors.white} />
            </Pressable>
            <Pressable
              onPress={() => setTorch((t) => !t)}
              style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', borderColor: 'rgba(255, 255, 255, 0.2)', borderWidth: 1 }}
              className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
              accessibilityLabel="Toggle torch">
              <Ionicons name={torch ? 'flash' : 'flash-outline'} size={20} color={colors.white} />
            </Pressable>
          </View>
        </View>

        {lastToast ? (
          <View className="absolute bottom-3 self-center rounded-full bg-highlight px-4 py-1.5">
            <Text size="c1" className="font-bold text-highlight-foreground">
              ✓ {lastToast}
            </Text>
          </View>
        ) : permission?.granted ? (
          <View
            pointerEvents="none"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            className="absolute bottom-2.5 self-center rounded-full px-3 py-1">
            <Text size="c1" className="font-medium text-white">
              Point camera at product barcode or QR
            </Text>
          </View>
        ) : null}
      </View>

      {/* Missing Barcode Smart Action Banner */}
      {missingBarcode && onAddProductWithBarcode && (
        <View className="flex-row items-center justify-between gap-2 border-b border-primary/20 bg-emerald-soft px-4 py-2.5">
          <View className="min-w-0 flex-1">
            <Text size="c1" numberOfLines={1} className="font-bold text-foreground">
              {missingBarcode.suggestedName
                ? `Found: ${missingBarcode.suggestedName}`
                : `New barcode: ${missingBarcode.barcode}`}
            </Text>
            <Text size="c1" variant="muted">
              Not in your shop inventory yet
            </Text>
          </View>
          <Pressable
            onPress={() => {
              const code = missingBarcode.barcode;
              setMissingBarcode(null);
              onAddProductWithBarcode(code);
            }}
            className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-3.5 active:opacity-80">
            <Ionicons name="add" size={16} color={colors.highlight} />
            <Text size="c1" className="font-bold text-white">
              Add Product
            </Text>
          </Pressable>
        </View>
      )}

      {/* Search by Item Name OR Enter Barcode */}
      <View className="border-b border-border bg-card px-4 py-2.5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <SearchBar
              value={manualCode}
              onChangeText={setManualCode}
              onClear={() => setManualCode('')}
              placeholder="Search item name or barcode..."
              onSubmitEditing={() => {
                if (foundProducts.length === 1 && !isLikelyBarcode) {
                  handleAddSearchedProduct(foundProducts[0]);
                  return;
                }
                void handleLookupAndAdd(manualCode);
                setManualCode('');
              }}
            />
          </View>
          <Pressable
            onPress={() => {
              if (!hasManualText) return;
              void handleLookupAndAdd(manualCode);
              setManualCode('');
            }}
            disabled={!hasManualText}
            className={cn(
              'h-12 items-center justify-center rounded-full px-4 active:opacity-80',
              hasManualText ? 'bg-primary' : 'bg-muted'
            )}>
            <Text
              size="c1"
              className={cn('font-bold', hasManualText ? 'text-white' : 'text-muted-foreground')}>
              Scan
            </Text>
          </Pressable>
        </View>

        {/* Live Search Dropdown Results */}
        {showSearchDropdown ? (
          <View className="mt-2 overflow-hidden rounded-2xl border border-border/80 bg-background">
            {isSearching ? (
              <View className="flex-row items-center justify-center gap-2 py-3">
                <ActivityIndicator size="small" color={colors.primary} />
                <Text size="c1" variant="muted">
                  Searching stock...
                </Text>
              </View>
            ) : foundProducts.length === 0 ? (
              <View className="flex-row items-center justify-between px-3.5 py-3">
                <Text size="c1" variant="muted">
                  No stock item found for “{debouncedQuery}”
                </Text>
                <Pressable
                  onPress={() => {
                    setManualCode('');
                    onOpenQuickAdd();
                  }}
                  className="rounded-full bg-emerald-soft px-3 py-1 active:opacity-70">
                  <Text size="c1" className="font-bold text-primary">
                    + Quick Add
                  </Text>
                </Pressable>
              </View>
            ) : (
              foundProducts.map((prod, idx) => (
                <Pressable
                  key={prod.id}
                  onPress={() => handleAddSearchedProduct(prod)}
                  className={cn(
                    'flex-row items-center justify-between px-3.5 py-2.5 active:bg-muted',
                    idx > 0 && 'border-t border-border/50'
                  )}>
                  <View className="min-w-0 flex-1 pr-2">
                    <Text size="p2" numberOfLines={1} className="font-semibold text-foreground">
                      {prod.name}
                    </Text>
                    {!isBillingOnly ? (
                      <Text
                        size="c1"
                        variant="muted"
                        style={
                          Number(prod.stock_qty) <= 0
                            ? { color: isFlexible ? colors.warningDark : colors.error }
                            : undefined
                        }>
                        {Number(prod.stock_qty) <= 0 && isFlexible
                          ? t('inventoryMode.willGoNegativeHint', {
                              qty: formatQty(Number(prod.stock_qty)),
                              unit: prod.unit,
                            })
                          : Number(prod.stock_qty) <= 0
                            ? t('inventoryMode.outOfStockHint')
                            : t('inventoryMode.stockLabel', {
                                qty: formatQty(Number(prod.stock_qty)),
                                unit: prod.unit,
                              })}
                      </Text>
                    ) : null}
                  </View>
                  <View className="flex-row items-center gap-2">
                    <MoneyText
                      amount={
                        priceTier === 'wholesale' && prod.wholesale_price
                          ? prod.wholesale_price
                          : prod.selling_price
                      }
                      size="p2"
                      className="font-bold text-primary"
                    />
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary">
                      <Ionicons name="add" size={16} color={colors.white} />
                    </View>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        ) : null}
      </View>

      {/* Live Cart Area */}
      <View className="flex-1 bg-background px-4 pt-3">
        {/* Clean Header Row */}
        <View className="mb-2.5 flex-row items-center justify-between gap-2">
          <Text size="s2" className="font-bold text-foreground">
            Current Bill ({items.length})
          </Text>
          <View className="flex-row rounded-full border border-border bg-muted p-0.5">
            {(['retail', 'wholesale'] as const).map((tier) => {
              const active = priceTier === tier;
              return (
                <Pressable
                  key={tier}
                  onPress={() => setPriceTier(tier)}
                  className={cn('rounded-full px-3 py-1', active && 'bg-secondary')}>
                  <Text
                    size="c1"
                    className={cn(
                      'font-bold capitalize',
                      active ? 'text-white' : 'text-muted-foreground'
                    )}>
                    {tier === 'retail' ? 'Retail' : 'Wholesale'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Secondary Action Chips Row (Vehicle optional + Quick Add when items exist) */}
        {(vertical.supportsVehicleDetails || items.length > 0) && (
          <View className="mb-3 flex-row items-center gap-2">
            {vertical.supportsVehicleDetails ? (
              <Pressable
                onPress={() => setVehicleSheetOpen(true)}
                className="min-w-0 flex-1 flex-row items-center justify-between rounded-xl border border-primary/25 bg-emerald-soft px-3 py-2 active:opacity-80">
                <View className="min-w-0 flex-1 flex-row items-center gap-1.5 pr-1">
                  <Ionicons name="bus-outline" size={15} color={colors.primary} />
                  <Text size="c1" numberOfLines={1} className="font-bold text-primary">
                    {vehicleInfo?.vehicle_number
                      ? `${vehicleInfo.vehicle_number}${vehicleInfo.driver_name ? ` • ${vehicleInfo.driver_name}` : ''}`
                      : 'Add Vehicle / Driver'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </Pressable>
            ) : null}

            {items.length > 0 ? (
              <Pressable
                onPress={onOpenQuickAdd}
                className="flex-row items-center gap-1 rounded-xl border border-primary/25 bg-emerald-soft px-3 py-2 active:opacity-75">
                <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                <Text size="c1" className="font-bold text-primary">
                  Quick Add
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {items.length === 0 ? (
            <View className="mt-2 items-center rounded-3xl border border-dashed border-border bg-card px-5 py-7">
              <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-emerald-soft">
                <Ionicons name="receipt-outline" size={24} color={colors.primary} />
              </View>
              <Text size="p1" className="text-center font-bold text-foreground">
                Bill abhi khaali hai
              </Text>
              <Text size="c1" variant="muted" className="mt-1 text-center">
                Barcode scan karein, upar item name search karein, ya bina barcode item add karein.
              </Text>

              <Pressable
                onPress={onOpenQuickAdd}
                className="mt-4 w-full flex-row items-center justify-between rounded-2xl border border-primary/30 bg-emerald-soft px-4 py-3 active:opacity-80">
                <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary">
                    <Ionicons name="add" size={20} color={colors.white} />
                  </View>
                  <View className="flex-1">
                    <Text size="p2" className="font-bold text-primary">
                      Quick Add (No Barcode)
                    </Text>
                    <Text size="c1" variant="muted" numberOfLines={1}>
                      {quickAddHint}
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.primary} />
              </Pressable>
            </View>
          ) : (
            items.map((item) => (
              <CartLineRow
                key={item.key}
                item={item}
                onInc={incrementQty}
                onDec={decrementQty}
              />
            ))
          )}
        </ScrollView>
      </View>

      <ScreenFooter variant="card">
        <View className="flex-row items-center justify-between gap-2.5">
          <View>
            <Text size="c1" variant="muted">
              {priceTier === 'wholesale' ? t('billing.wholesale') : t('billing.total')}
            </Text>
            <MoneyText amount={summary.totalAmount} size="h4" className="font-bold text-foreground" />
          </View>
          <Pressable
            onPress={() => void handleGenerateBill('estimate')}
            disabled={items.length === 0 || createInvoice.isPending}
            className={cn(
              'min-h-14 items-center justify-center rounded-2xl border px-3.5 active:opacity-80',
              items.length > 0 ? 'border-border bg-card' : 'border-border/50 bg-muted'
            )}>
            <Text
              size="c1"
              className={cn(
                'font-bold',
                items.length > 0 ? 'text-foreground' : 'text-muted-foreground'
              )}>
              {t('billing.kacchaBillBtn')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleGenerateBill('bill')}
            disabled={items.length === 0 || createInvoice.isPending}
            className={cn(
              'min-h-14 flex-1 items-center justify-center rounded-2xl px-4 active:opacity-85',
              items.length > 0 ? 'bg-highlight' : 'bg-muted'
            )}>
            <Text
              size="p1"
              className={cn(
                'font-bold',
                items.length > 0 ? 'text-highlight-foreground' : 'text-muted-foreground'
              )}>
              {createInvoice.isPending ? t('billing.creatingBill') : t('billing.pakkaBillBtn')}
            </Text>
          </Pressable>
        </View>
      </ScreenFooter>
      <VehicleDetailsSheet
        visible={vehicleSheetOpen}
        initial={vehicleInfo}
        isMechanic={vertical.key === 'mechanic'}
        onClose={() => setVehicleSheetOpen(false)}
        onSave={setVehicleInfo}
      />
    </ScreenContainer>
  );
};
