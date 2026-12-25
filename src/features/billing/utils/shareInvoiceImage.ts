import type { RefObject } from 'react';
import type { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { toast } from '@/components/primitives/toast';
import { buildInvoiceShareText, openWhatsAppMessage } from '@/utils/whatsapp';
import type { Invoice, Shop } from '@/types/pos';

type CaptureRefFn = (
  viewRef: RefObject<View | null> | View,
  options?: {
    format?: 'png' | 'jpg' | 'webm';
    quality?: number;
    result?: 'tmpfile' | 'base64' | 'data-uri';
  }
) => Promise<string>;

/**
 * Safely resolves react-native-view-shot at runtime so the app never crashes
 * if a Dev Client APK hasn't been rebuilt yet after adding the package.
 */
function loadCaptureRef(): CaptureRefFn | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-view-shot') as { captureRef?: CaptureRefFn };
    return typeof mod?.captureRef === 'function' ? mod.captureRef : null;
  } catch {
    return null;
  }
}

export interface ShareInvoiceImageResult {
  mode: 'image' | 'pdf_fallback' | 'text_fallback';
}

/**
 * Captures the rendered styled invoice view as a crisp GPay/PhonePe-style PNG image,
 * copies the rich formatted invoice text to clipboard (so users can paste the caption
 * cleanly in WhatsApp even on Android devices that drop EXTRA_TEXT on image shares),
 * and opens the native share sheet.
 */
export async function shareInvoiceAsImageWithText(params: {
  viewRef: RefObject<View | null>;
  invoice: Invoice;
  shop?: Shop | null;
  fallbackPdfShare?: () => Promise<void>;
}): Promise<ShareInvoiceImageResult> {
  const { viewRef, invoice, shop, fallbackPdfShare } = params;
  const captionText = buildInvoiceShareText(invoice, shop);

  try {
    await Clipboard.setStringAsync(captionText);
  } catch {
    // Non-fatal if clipboard unavailable
  }

  const captureRef = loadCaptureRef();
  if (captureRef && viewRef.current && (await Sharing.isAvailableAsync())) {
    try {
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      toast.info('Invoice text copied! Paste as caption in WhatsApp.');
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        UTI: 'public.png',
        dialogTitle: `Share Bill #${invoice.invoice_number}`,
      });
      return { mode: 'image' };
    } catch {
      // Fall through to PDF/text fallback if capture fails
    }
  }

  if (fallbackPdfShare) {
    toast.info('Invoice text copied! Sharing bill PDF.');
    await fallbackPdfShare();
    return { mode: 'pdf_fallback' };
  }

  await openWhatsAppMessage(invoice.customer_phone, captionText);
  return { mode: 'text_fallback' };
}
