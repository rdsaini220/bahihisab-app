import React, { useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { toast } from '@/components/primitives/toast';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useShare } from '@/core/hooks/useShare';
import { httpClient } from '@/core/lib/axios';
import { routes } from '@/core/navigation/routes';
import { saveAndShareFile } from '@/core/utils/fileExport';
import { CheckoutScreen } from '@/features/billing/screens/CheckoutScreen';

export default function CheckoutRoute() {
  const router = useRouter();
  const { invoiceId } = useLocalSearchParams<{ invoiceId?: string }>();
  const { shareContent } = useShare();

  const handleShareWhatsApp = useCallback(
    async (id: string) => {
      await shareContent({
        channel: 'WhatsApp',
        title: `${BRAND_CONFIG.name} Invoice`,
        message: `Thank you for shopping with us! View your digital invoice from ${BRAND_CONFIG.name}:\n${BRAND_CONFIG.websiteUrl}/i/${id}`,
      });
    },
    [shareContent]
  );

  const handlePrintThermal = useCallback(async () => {
    toast.info('Connect a 58mm/80mm Bluetooth printer in Settings to print directly.');
  }, []);

  const handleDownloadReceipt = useCallback(async (id: string) => {
    try {
      const res = await httpClient.get<string>(`/invoices/${id}/receipt`, {
        params: { format: '80mm' },
        responseType: 'text',
      });
      await saveAndShareFile({
        content: typeof res.data === 'string' ? res.data : JSON.stringify(res.data),
        fileName: `bahihisab-invoice-${id.slice(0, 8)}.html`,
        mimeType: 'text/html',
        dialogTitle: 'Save or Share Receipt',
      });
    } catch {
      toast.error('Unable to download receipt right now.');
    }
  }, []);

  return (
    <CheckoutScreen
      invoiceId={invoiceId ?? ''}
      onShareWhatsApp={handleShareWhatsApp}
      onPrintThermal={handlePrintThermal}
      onDownloadReceipt={handleDownloadReceipt}
      onDoneNewBill={() => router.replace(routes.billing.scan)}
    />
  );
}
