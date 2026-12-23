import React, { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { httpClient } from '@/core/lib/axios';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import type { ApiResponse } from '@/types/common';

interface DecodedSupplierInvoice {
  invoice_number: string;
  shop_name: string;
  total_amount: string;
  items: Array<{
    name: string;
    qty: string;
    unit_price: string;
    line_total: string;
  }>;
}

interface ScanSupplierQrScreenProps {
  onImported: () => void;
}

function extractShortToken(raw: string): string | null {
  const match = raw.match(/\/i\/([A-Za-z0-9_-]{6,})/);
  return match?.[1] ?? null;
}

export const ScanSupplierQrScreen: React.FC<ScanSupplierQrScreenProps> = ({ onImported }) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [decoded, setDecoded] = useState<DecodedSupplierInvoice | null>(null);
  const [importing, setImporting] = useState(false);
  const scanLockRef = useRef(0);

  const handleQrScanned = useCallback(async ({ data }: { data: string }) => {
    const now = Date.now();
    if (now - scanLockRef.current < 1500) return;
    scanLockRef.current = now;

    const token = extractShortToken(data);
    if (!token) {
      toast.info('Scan a valid BahiHisab Smart Invoice QR.');
      return;
    }

    try {
      const res = await httpClient.get<ApiResponse<DecodedSupplierInvoice>>(
        `/invoices/qr/${encodeURIComponent(token)}`
      );
      setDecoded(res.data.data);
      toast.success('Verified Smart Invoice QR loaded.');
    } catch {
      toast.error('Could not decode supplier QR invoice.');
    }
  }, []);

  const handleImport = async () => {
    if (!decoded) return;
    setImporting(true);
    try {
      await httpClient.post('/purchases', {
        supplier_name: decoded.shop_name,
        invoice_no: decoded.invoice_number,
        items: decoded.items.map((it) => ({
          name_extracted: it.name,
          qty: it.qty,
          purchase_price: it.unit_price,
        })),
      });
      toast.success('Supplier items imported into draft purchases.');
      onImported();
    } catch {
      toast.error('Failed to import supplier items.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ScreenContainer>
      <Header
        title="Scan Supplier Invoice QR"
        showBackButton
        rightActions={
          <Pressable onPress={() => setTorch((t) => !t)} hitSlop={8} className="active:opacity-70">
            <Ionicons name={torch ? 'flash' : 'flash-outline'} size={22} color={colors.foreground} />
          </Pressable>
        }
      />

      <View className="relative h-64 w-full bg-secondary">
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            enableTorch={torch}
            onBarcodeScanned={handleQrScanned}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <Text size="p2" className="text-center text-white">
              Allow camera access to scan supplier Smart Invoice QR codes.
            </Text>
            <Button label="Allow Camera" onPress={() => void requestPermission()} />
          </View>
        )}
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="h-40 w-40">
            <View className="absolute left-0 top-0 h-7 w-7 rounded-tl-lg border-l-4 border-t-4 border-highlight" />
            <View className="absolute right-0 top-0 h-7 w-7 rounded-tr-lg border-r-4 border-t-4 border-highlight" />
            <View className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-lg border-b-4 border-l-4 border-highlight" />
            <View className="absolute bottom-0 right-0 h-7 w-7 rounded-br-lg border-b-4 border-r-4 border-highlight" />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="pt-4">
          {!decoded ? (
            <View className="items-center rounded-2xl border border-border bg-card p-6">
              <Ionicons name="qr-code-outline" size={36} color={colors.primary} />
              <Text size="p2" className="mt-2 text-center font-semibold text-foreground">
                Point camera at a BahiHisab Smart Invoice QR
              </Text>
            </View>
          ) : (
            <View className="gap-3 rounded-2xl border border-success/40 bg-card p-4">
              <View className="flex-row items-center justify-between">
                <Text size="s2" className="font-bold text-foreground">
                  {decoded.shop_name}
                </Text>
                <View className="rounded-full bg-success-soft px-2.5 py-0.5">
                  <Text size="c1" className="font-bold text-success-dark">
                    Verified
                  </Text>
                </View>
              </View>
              <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                Invoice #{decoded.invoice_number}
              </Text>
              <View className="gap-2 border-t border-border/50 pt-3">
                {decoded.items.map((it, idx) => (
                  <View key={`${it.name}-${idx}`} className="flex-row justify-between">
                    <Text size="p2" className="flex-1 pr-2 text-foreground">
                      {it.qty} × {it.name}
                    </Text>
                    <MoneyText amount={it.line_total} size="p2" className="font-bold text-foreground" />
                  </View>
                ))}
              </View>
              <View className="flex-row justify-between border-t border-border pt-3">
                <Text size="p2" className="font-bold text-foreground">
                  Total
                </Text>
                <MoneyText amount={decoded.total_amount} size="s1" className="font-bold text-foreground" />
              </View>
            </View>
          )}
        </AppContainer>
      </ScrollView>

      {decoded && (
        <ScreenFooter variant="card">
          <Pressable
            onPress={() => void handleImport()}
            disabled={importing}
            className={`min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80 ${
              importing ? 'opacity-60' : ''
            }`}>
            <Text size="p1" className="font-bold text-highlight-foreground">
              {importing ? 'Importing...' : 'Import All Items to Purchases'}
            </Text>
          </Pressable>
        </ScreenFooter>
      )}
    </ScreenContainer>
  );
};
