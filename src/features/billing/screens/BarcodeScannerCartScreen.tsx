import React, { memo, useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { PRODUCT_BARCODE_TYPES } from '@/components/pos/BarcodeScannerModal';
import { MoneyText } from '@/components/pos/MoneyText';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { httpClient } from '@/core/lib/axios';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useTheme } from '@/core/hooks/useTheme';
import { useCartStore } from '@/core/store/cart.store';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useShopStore } from '@/core/store/shop.store';
import { useCreateInvoice } from '@/features/billing/api/useBillingApi';
import { VehicleDetailsSheet } from '@/features/billing/components/VehicleDetailsSheet';
import type { ApiResponse } from '@/types/common';
import type { CartItem, Product } from '@/types/pos';
import { formatQty } from '@/utils/money';
import { scanBarcodeFromGalleryImage } from '@/utils/mlKitBarcode';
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
}>(({ item, onInc, onDec }) => (
  <View className="mb-2 flex-row items-center justify-between rounded-2xl border border-border/60 bg-muted p-3">
    <View className="min-w-0 flex-1 pr-2">
      <Text size="p2" numberOfLines={1} className="font-semibold text-foreground">
        {item.name}
      </Text>
      <MoneyText amount={item.unitPrice} size="c1" variant="muted" />
    </View>

    <View className="flex-row items-center gap-2">
      <Pressable
        onPress={() => onDec(item.key)}
        className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card active:opacity-70">
        <Text size="p1" className="font-bold text-foreground">
          −
        </Text>
      </Pressable>
      <Text
        size="p2"
        className="min-w-8 text-center font-bold text-foreground"
        style={{ fontVariant: ['tabular-nums'] }}>
        {formatQty(item.qty)}
      </Text>
      <Pressable
        onPress={() => onInc(item.key)}
        className="h-9 w-9 items-center justify-center rounded-xl bg-primary active:opacity-70">
        <Text size="p1" className="font-bold text-white">
          +
        </Text>
      </Pressable>
    </View>
  </View>
));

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
  const { colors, isDark } = useTheme();
  const vertical = useVerticalConfig();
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

  const handleLookupAndAdd = useCallback(
    async (rawCode: string) => {
      const classified = classifyScannedCode(rawCode);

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
        toast.success(`Estimate ${inv.invoice_number} saved (no stock deducted)`);
        onBack();
      } else {
        onCheckoutCreated(inv.id);
      }
    } catch (err) {
      const httpStatus = (err as { status?: number; response?: { status?: number } })?.status
        ?? (err as { response?: { status?: number } })?.response?.status;
      const isClientError = typeof httpStatus === 'number' && httpStatus >= 400 && httpStatus < 500;
      if (isClientError) {
        // Real validation / permission error — keep cart intact and never enqueue offline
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

  return (
    <ScreenContainer includeSafeArea statusBarStyle="light">
      {/* Top Camera Viewfinder (Google ML Kit on Android, Vision on iOS) */}
      <View className="relative h-64 w-full bg-secondary">
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            enableTorch={torch}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{ barcodeTypes: [...PRODUCT_BARCODE_TYPES] }}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <Ionicons name="camera-outline" size={36} color={colors.white} />
            <Text size="p2" className="text-center text-white">
              Camera permission required to scan barcodes.
            </Text>
            <Button label="Allow Camera" onPress={() => void requestPermission()} />
          </View>
        )}

        {/* #A3E635 L-Shaped Scanner Brackets */}
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="h-32 w-56">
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
            className="h-10 w-10 items-center justify-center rounded-full bg-black/50 active:opacity-70">
            <Ionicons name="arrow-back" size={20} color={colors.white} />
          </Pressable>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void handleGalleryScan()}
              className="h-10 w-10 items-center justify-center rounded-full bg-black/50 active:opacity-70"
              accessibilityLabel="Scan barcode from gallery photo">
              <Ionicons name="image-outline" size={20} color={colors.white} />
            </Pressable>
            <Pressable
              onPress={() => setTorch((t) => !t)}
              className="h-10 w-10 items-center justify-center rounded-full bg-black/50 active:opacity-70"
              accessibilityLabel="Toggle torch">
              <Ionicons name={torch ? 'flash' : 'flash-outline'} size={20} color={colors.white} />
            </Pressable>
          </View>
        </View>

        {lastToast && (
          <View className="absolute bottom-3 self-center rounded-full bg-highlight px-4 py-1.5">
            <Text size="c1" className="font-bold text-highlight-foreground">
              ✓ {lastToast}
            </Text>
          </View>
        )}
      </View>

      {/* Auto-fill / Missing Barcode Smart Action Banner */}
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

      {/* Manual Barcode Input */}
      <View className="flex-row items-center gap-2 border-b border-border bg-card px-4 py-2.5">
        <View className="flex-1">
          <Input
            value={manualCode}
            onChangeText={setManualCode}
            placeholder="Enter barcode manually..."
            className="min-h-11"
            onSubmitEditing={() => {
              void handleLookupAndAdd(manualCode);
              setManualCode('');
            }}
          />
        </View>
        <Pressable
          onPress={() => {
            void handleLookupAndAdd(manualCode);
            setManualCode('');
          }}
          className="min-h-11 items-center justify-center rounded-xl bg-primary px-4 active:opacity-80">
          <Text size="l1" className="font-bold text-white">
            Add
          </Text>
        </Pressable>
      </View>

      {/* Live Cart */}
      <View className="flex-1 bg-background px-4 pt-3">
        {vertical.supportsVehicleDetails ? (
          <Pressable
            onPress={() => setVehicleSheetOpen(true)}
            className="mb-2.5 flex-row items-center justify-between rounded-xl border border-primary/30 bg-emerald-soft px-3.5 py-2 active:opacity-80">
            <View className="min-w-0 flex-1 flex-row items-center gap-2 pr-2">
              <Ionicons name="bus-outline" size={16} color={colors.primary} />
              <Text size="c1" numberOfLines={1} className="font-bold text-primary">
                {vehicleInfo?.vehicle_number
                  ? `${vehicleInfo.vehicle_number}${vehicleInfo.driver_name ? ` • ${vehicleInfo.driver_name}` : ''}`
                  : '+ Add Vehicle / Bus & Driver'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.primary} />
          </Pressable>
        ) : null}

        <View className="mb-3 flex-row items-center justify-between gap-2">
          <Text size="s2" className="font-bold text-foreground">
            Current Bill ({items.length})
          </Text>
          <View className="flex-row items-center gap-2">
            {/* V2 2-Tier Retail / Wholesale Toggle */}
            <View className="flex-row rounded-full border border-border bg-muted p-0.5">
              {(['retail', 'wholesale'] as const).map((tier) => {
                const active = priceTier === tier;
                return (
                  <Pressable
                    key={tier}
                    onPress={() => setPriceTier(tier)}
                    className={`rounded-full px-2.5 py-1 ${active ? 'bg-secondary' : ''}`}>
                    <Text
                      size="c1"
                      className={`font-bold capitalize ${
                        active ? 'text-white' : 'text-muted-foreground'
                      }`}>
                      {tier === 'retail' ? 'Retail' : 'Whlsl'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={onOpenQuickAdd}
              className="flex-row items-center gap-1 rounded-full bg-emerald-soft px-3 py-1.5 active:opacity-70">
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text size="c1" variant="primary" className="font-bold">
                Quick Add
              </Text>
            </Pressable>
          </View>
        </View>

        <ScrollView>
          {items.length === 0 ? (
            <View className="items-center py-10">
              <Text size="p2" variant="muted">
                Scan a product barcode or tap Quick Add for loose items.
              </Text>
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
              {priceTier === 'wholesale' ? 'Wholesale' : 'Total'}
            </Text>
            <MoneyText amount={summary.totalAmount} size="h4" className="font-bold text-foreground" />
          </View>
          <Pressable
            onPress={() => void handleGenerateBill('estimate')}
            disabled={items.length === 0 || createInvoice.isPending}
            className={`min-h-14 items-center justify-center rounded-2xl border border-border bg-card px-3.5 active:opacity-80 ${
              items.length === 0 ? 'opacity-50' : ''
            }`}>
            <Text size="c1" className="font-bold text-foreground">
              Estimate
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleGenerateBill('bill')}
            disabled={items.length === 0 || createInvoice.isPending}
            className={`min-h-14 flex-1 items-center justify-center rounded-2xl bg-highlight px-4 active:opacity-80 ${
              items.length === 0 ? 'opacity-50' : ''
            }`}>
            <Text size="p1" className="font-bold text-highlight-foreground">
              {createInvoice.isPending ? 'Creating...' : 'Generate Bill'}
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
