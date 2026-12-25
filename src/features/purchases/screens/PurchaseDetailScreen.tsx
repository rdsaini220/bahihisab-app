import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { InvoiceActionButtons } from '@/components/pos/InvoiceActionButtons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useConfirmPurchase, usePurchase } from '../api/usePurchasesApi';
import { PurchaseBahiKhataView } from '../components/PurchaseBahiKhataView';
import type { Purchase } from '@/types/pos';

interface PurchaseDetailScreenProps {
  purchaseId: string;
  onBack: () => void;
  onPaySupplier: (purchase: Purchase) => void;
  onOpenParty?: (partyId: string) => void;
  onShareWhatsApp: (purchase: Purchase) => void;
  onPrint: (purchase: Purchase) => void;
  onDownloadPdf: (purchase: Purchase) => void;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0.00';
  return `₹${Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const PurchaseDetailScreen: React.FC<PurchaseDetailScreenProps> = ({
  purchaseId,
  onBack,
  onPaySupplier,
  onOpenParty,
  onShareWhatsApp,
  onPrint,
  onDownloadPdf,
}) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const query = usePurchase(purchaseId);
  const confirmMutation = useConfirmPurchase();

  const purchase = query.data;

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <Header title="Purchase Bill" onBackPress={onBack} />
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (query.isError || !purchase) {
    return (
      <ScreenContainer>
        <Header title="Purchase Bill" onBackPress={onBack} />
        <AppContainer className="pt-4">
          <EmptyState
            type="error"
            title="Purchase bill not found"
            description={query.error?.message || 'Unable to load purchase invoice details.'}
            actionLabel="Retry"
            onAction={() => void query.refetch()}
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  const isReturn = purchase.doc_type === 'purchase_return';
  const due = Number(purchase.due_amount ?? 0);
  const paid = Number(purchase.paid_amount ?? 0);
  const isPaid = purchase.payment_status === 'paid' || (!isReturn && due <= 0 && paid > 0);
  const isConfirmed = purchase.ocr_status === 'confirmed';
  const accent = isReturn ? colors.errorDark : isDark ? colors.foreground : colors.secondary;
  const bannerBg = isReturn ? colors.errorSoft : isDark ? colors.muted : colors.card;
  const bannerBorder = isReturn ? colors.error : colors.border;
  const canPay = !isReturn && due > 0 && Boolean(purchase.party_id);

  const handleConfirm = async () => {
    try {
      await confirmMutation.mutateAsync({ purchaseId: purchase.id });
      void query.refetch();
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <ScreenContainer>
      <Header
        title={isReturn ? 'Purchase Return' : 'Purchase Bill'}
        onBackPress={onBack}
      />

      <ScrollView contentContainerStyle={normalScrollStyle} showsVerticalScrollIndicator={false}>
        <AppContainer className="gap-4 pt-4">
          {/* Theme-aligned Inward Summary Strip */}
          <View
            style={{ backgroundColor: bannerBg, borderColor: bannerBorder, borderWidth: 1 }}
            className="flex-row items-center justify-between rounded-2xl p-4">
            <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
              <Ionicons
                name={isReturn ? 'return-up-back' : 'receipt'}
                size={26}
                color={accent}
              />
              <View className="min-w-0 flex-1">
                <Text
                  size="p2"
                  numberOfLines={1}
                  className="font-bold text-foreground"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {purchase.invoice_no ? `Bill #${purchase.invoice_no}` : 'Purchase Voucher'}
                </Text>
                <Text size="c1" variant="muted" className="mt-0.5">
                  {purchase.items.length} item(s) •{' '}
                  {isConfirmed ? 'Stock updated' : `Status: ${purchase.ocr_status}`}
                </Text>
              </View>
            </View>
            <View className="items-end">
              <Text
                size="h4"
                style={{ color: accent, fontVariant: ['tabular-nums'] }}
                className="font-bold">
                {fmtMoney(purchase.total_amount)}
              </Text>
              {!isReturn && due > 0 ? (
                <Text
                  size="c1"
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="font-bold text-warning-dark dark:text-warning">
                  Due: {fmtMoney(due)}
                </Text>
              ) : isPaid ? (
                <Text size="c1" className="font-bold text-primary">
                  Fully Paid
                </Text>
              ) : null}
            </View>
          </View>

          {/* Proper Styled Purchase Bahi-Khata Voucher Preview */}
          <PurchaseBahiKhataView purchase={purchase} shopName={activeShop?.name} />

          {/* Optional Attached Supplier Bill Photo */}
          {purchase.bill_image_url ? (
            <View className="overflow-hidden rounded-2xl border border-border bg-card p-3.5">
              <Text size="p2" className="mb-2 font-bold text-foreground">
                Original Bill Photo
              </Text>
              <Image
                source={{ uri: purchase.bill_image_url }}
                className="h-52 w-full rounded-xl bg-muted"
                resizeMode="cover"
              />
            </View>
          ) : null}

          {/* View Supplier Ledger Shortcut */}
          {purchase.party_id && onOpenParty ? (
            <Pressable
              onPress={() => onOpenParty(purchase.party_id!)}
              className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5 active:opacity-80">
              <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
                <View
                  style={{ backgroundColor: bannerBg }}
                  className="h-9 w-9 items-center justify-center rounded-xl">
                  <Ionicons name="book-outline" size={18} color={accent} />
                </View>
                <View className="min-w-0 flex-1">
                  <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                    {purchase.supplier_name || 'Supplier'} Khata
                  </Text>
                  <Text size="c1" variant="muted">
                    View full supplier statement & payments
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </Pressable>
          ) : null}

          {/* Uniform Share / Print / PDF Row */}
          <InvoiceActionButtons
            onShareWhatsApp={() => onShareWhatsApp(purchase)}
            onPrint={() => onPrint(purchase)}
            onDownloadPdf={() => onDownloadPdf(purchase)}
          />
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <View className="gap-2">
          {!isConfirmed ? (
            <Button
              variant={canPay ? 'secondary' : 'highlight'}
              label={confirmMutation.isPending ? 'Updating stock...' : 'Confirm & Update Stock'}
              loading={confirmMutation.isPending}
              disabled={confirmMutation.isPending}
              onPress={() => void handleConfirm()}
            />
          ) : null}
          {canPay ? (
            <Button
              variant="highlight"
              label={`Pay Supplier Due (${fmtMoney(due)})`}
              onPress={() => onPaySupplier(purchase)}
            />
          ) : isConfirmed ? (
            <Button variant="highlight" label="Done" onPress={onBack} />
          ) : null}
        </View>
      </ScreenFooter>
    </ScreenContainer>
  );
};
