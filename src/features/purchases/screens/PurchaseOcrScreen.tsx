import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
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
import { isUpgradeRequiredError, useUpgradePromptStore } from '@/core/store/upgradePrompt.store';
import { getApiErrorMessage } from '@/core/utils/apiError';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useConfirmPurchase } from '@/features/purchases/api/usePurchasesApi';
import type { ApiResponse } from '@/types/common';
import type { Purchase } from '@/types/pos';
import { formatQty } from '@/utils/money';

interface PurchaseOcrScreenProps {
  onConfirmed: () => void;
}

export const PurchaseOcrScreen: React.FC<PurchaseOcrScreenProps> = ({ onConfirmed }) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const confirmPurchase = useConfirmPurchase();

  const [uploading, setUploading] = useState(false);
  const [purchase, setPurchase] = useState<Purchase | null>(null);

  const runOcrFromAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: asset.fileName || 'purchase_bill.jpg',
        type: asset.mimeType || 'image/jpeg',
      } as unknown as Blob);

      const res = await httpClient.post<ApiResponse<Purchase>>('/purchases/ocr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPurchase(res.data.data);
      toast.success('Bill extracted — please review before saving stock.');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'OCR extraction failed. Please retake a clearer photo.');
      const upgradeCheck = isUpgradeRequiredError(err);
      if (upgradeCheck.isUpgrade) {
        useUpgradePromptStore.getState().open(msg, upgradeCheck.code);
      } else {
        toast.error(msg);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCapture = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      toast.error('Camera permission is required to capture purchase bills.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      await runOcrFromAsset(result.assets[0]);
    }
  };

  const handlePickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      await runOcrFromAsset(result.assets[0]);
    }
  };

  const handleConfirm = async () => {
    if (!purchase) return;
    try {
      await confirmPurchase.mutateAsync({ purchaseId: purchase.id });
      onConfirmed();
    } catch {
      // Handled by hook toast
    }
  };

  return (
    <ScreenContainer>
      <Header title="Purchase Bill OCR Scan" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-4 pt-3">
          <View className="items-center rounded-3xl border border-dashed border-border bg-card p-6">
            <View className="mb-3 self-center rounded-full bg-info-soft px-3 py-1">
              <Text size="c1" className="font-bold text-info-dark">
                AI OCR • Auto Extract
              </Text>
            </View>
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-emerald-soft">
              <Ionicons name="document-text-outline" size={28} color={colors.primary} />
            </View>
            <Text size="p2" className="mt-2 text-center font-bold text-foreground">
              Auto-fill stock from supplier bill photo
            </Text>
            <Text size="c1" variant="muted" className="mt-1 text-center">
              Always review extracted items before updating stock quantities.
            </Text>
            <View className="mt-4 w-full flex-row gap-2.5">
              <Button
                label="Capture"
                className="h-12 flex-1"
                loading={uploading}
                onPress={() => void handleCapture()}
              />
              <Button
                variant="outline"
                label="Gallery"
                className="h-12 flex-1"
                disabled={uploading}
                onPress={() => void handlePickGallery()}
              />
            </View>
          </View>

          {purchase && (
            <View className="gap-3 rounded-2xl border border-border bg-card p-4">
              <View className="flex-row items-center justify-between">
                <Text size="s2" className="font-bold text-foreground">
                  {purchase.supplier_name || 'Supplier Bill'}
                </Text>
                <View className="rounded-full bg-info-soft px-2.5 py-0.5">
                  <Text size="c1" className="font-bold uppercase text-info-dark">
                    {purchase.ocr_status}
                  </Text>
                </View>
              </View>
              <Text size="c1" variant="muted">
                Invoice: {purchase.invoice_no || '—'} • Date: {purchase.invoice_date || '—'}
              </Text>

              <View className="gap-2 border-t border-border/50 pt-3">
                {purchase.items.map((it) => (
                  <View key={it.id} className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text size="p2" className="font-semibold text-foreground">
                        {it.name_extracted}
                      </Text>
                      <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                        Qty: {formatQty(it.qty)} • Buy: ₹{it.purchase_price}
                      </Text>
                    </View>
                    <MoneyText amount={it.line_total} size="p2" className="font-bold text-foreground" />
                  </View>
                ))}
              </View>

              <View className="flex-row items-center justify-between border-t border-border pt-3">
                <Text size="p2" className="font-bold text-foreground">
                  Bill Total
                </Text>
                <MoneyText amount={purchase.total_amount} size="s1" className="font-bold text-foreground" />
              </View>
            </View>
          )}
        </AppContainer>
      </ScrollView>

      {purchase && (
        <ScreenFooter variant="card">
          <Pressable
            onPress={() => void handleConfirm()}
            disabled={confirmPurchase.isPending}
            className={`min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80 ${
              confirmPurchase.isPending ? 'opacity-60' : ''
            }`}>
            <Text size="p1" className="font-bold text-highlight-foreground">
              {confirmPurchase.isPending ? 'Updating Stock...' : 'Save Purchase & Update Stock'}
            </Text>
          </Pressable>
        </ScreenFooter>
      )}
    </ScreenContainer>
  );
};
