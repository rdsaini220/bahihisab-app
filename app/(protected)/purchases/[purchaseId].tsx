import React, { useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { toast } from '@/components/primitives/toast';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useShare } from '@/core/hooks/useShare';
import { routes } from '@/core/navigation/routes';
import { useShopStore } from '@/core/store/shop.store';
import { PurchaseDetailScreen } from '@/features/purchases/screens/PurchaseDetailScreen';
import { buildPurchaseReceiptHtml } from '@/features/purchases/utils/purchaseReceiptHtml';
import type { Purchase } from '@/types/pos';

export default function PurchaseDetailRoute() {
  const router = useRouter();
  const { purchaseId } = useLocalSearchParams<{ purchaseId?: string }>();
  const activeShop = useShopStore((s) => s.activeShop);
  const { shareContent } = useShare();

  const handleShareWhatsApp = useCallback(
    async (purchase: Purchase) => {
      try {
        const html = buildPurchaseReceiptHtml(purchase, activeShop?.name);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            UTI: '.pdf',
            dialogTitle: `Share Purchase Voucher ${purchase.invoice_no ?? ''}`.trim(),
          });
          return;
        }
      } catch {
        // Fallback to plain text share
      }
      await shareContent({
        channel: 'WhatsApp',
        title: `${BRAND_CONFIG.name} Purchase Voucher`,
        message: `Purchase Bill ${purchase.invoice_no ? `#${purchase.invoice_no} ` : ''}from ${purchase.supplier_name ?? 'Supplier'} — Total: ₹${purchase.total_amount}, Due: ₹${purchase.due_amount ?? 0}.`,
      });
    },
    [activeShop?.name, shareContent]
  );

  const handlePrint = useCallback(
    async (purchase: Purchase) => {
      try {
        const html = buildPurchaseReceiptHtml(purchase, activeShop?.name);
        await Print.printAsync({ html });
      } catch {
        toast.error('Unable to open print dialog right now.');
      }
    },
    [activeShop?.name]
  );

  const handleDownloadPdf = useCallback(
    async (purchase: Purchase) => {
      try {
        const html = buildPurchaseReceiptHtml(purchase, activeShop?.name);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            UTI: '.pdf',
            dialogTitle: 'Save or Share Purchase Voucher PDF',
          });
        } else {
          toast.success(`PDF saved: ${uri}`);
        }
      } catch {
        toast.error('Unable to generate purchase PDF right now.');
      }
    },
    [activeShop?.name]
  );

  return (
    <PurchaseDetailScreen
      purchaseId={purchaseId ?? ''}
      onBack={() => router.back()}
      onOpenParty={(partyId) => router.push(routes.udhar.detail(partyId))}
      onPaySupplier={(purchase) => {
        if (!purchase.party_id) return;
        router.push(
          routes.udhar.recordPayment({
            partyId: purchase.party_id,
            partyName: purchase.supplier_name ?? 'Supplier',
            direction: 'out',
            currentDue: String(purchase.due_amount ?? purchase.total_amount),
            phone: purchase.supplier_phone ?? undefined,
            purchaseId: purchase.id,
          })
        );
      }}
      onShareWhatsApp={handleShareWhatsApp}
      onPrint={handlePrint}
      onDownloadPdf={handleDownloadPdf}
    />
  );
}
