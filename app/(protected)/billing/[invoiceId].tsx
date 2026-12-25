import React, { useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { toast } from '@/components/primitives/toast';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useShare } from '@/core/hooks/useShare';
import { httpClient } from '@/core/lib/axios';
import { routes } from '@/core/navigation/routes';
import { useShopStore } from '@/core/store/shop.store';
import { InvoiceDetailScreen } from '@/features/billing/screens/InvoiceDetailScreen';

async function fetchInvoiceReceiptHtml(invoiceId: string, format: string): Promise<string> {
  const res = await httpClient.get<string>(`/invoices/${invoiceId}/receipt`, {
    params: { format },
    responseType: 'text',
  });
  return typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
}

export default function InvoiceDetailRoute() {
  const router = useRouter();
  const { invoiceId } = useLocalSearchParams<{ invoiceId?: string }>();
  const { shareContent } = useShare();
  const activeShop = useShopStore((s) => s.activeShop);
  const receiptFormat = activeShop?.invoice_config_json?.template ?? '80mm';

  const handleShareWhatsApp = useCallback(
    async (id: string) => {
      try {
        const html = await fetchInvoiceReceiptHtml(id, receiptFormat);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            UTI: '.pdf',
            dialogTitle: `Share ${BRAND_CONFIG.name} Invoice PDF`,
          });
          return;
        }
      } catch {
        // Fallback to sharing link
      }
      await shareContent({
        channel: 'WhatsApp',
        title: `${BRAND_CONFIG.name} Invoice`,
        message: `Thank you for shopping with ${activeShop?.name ?? BRAND_CONFIG.name}! View your digital invoice:\n${BRAND_CONFIG.invoicePreviewBaseUrl}/${id}`,
      });
    },
    [activeShop?.name, receiptFormat, shareContent]
  );

  const handlePrint = useCallback(
    async (id: string) => {
      try {
        const html = await fetchInvoiceReceiptHtml(id, receiptFormat);
        await Print.printAsync({ html });
      } catch {
        toast.error('Unable to open print dialog right now.');
      }
    },
    [receiptFormat]
  );

  const handleDownloadPdf = useCallback(
    async (id: string) => {
      try {
        const html = await fetchInvoiceReceiptHtml(id, receiptFormat);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            UTI: '.pdf',
            dialogTitle: 'Save or Share Invoice PDF',
          });
        } else {
          toast.success(`PDF generated: ${uri}`);
        }
      } catch {
        toast.error('Unable to generate PDF receipt right now.');
      }
    },
    [receiptFormat]
  );

  return (
    <InvoiceDetailScreen
      invoiceId={invoiceId ?? ''}
      onBack={() => router.back()}
      onEditOrCollect={(id) => router.push(routes.billing.checkout({ invoiceId: id }))}
      onOpenParty={(partyId) => router.push(routes.udhar.detail(partyId))}
      onShareWhatsApp={handleShareWhatsApp}
      onPrint={handlePrint}
      onDownloadPdf={handleDownloadPdf}
    />
  );
}
