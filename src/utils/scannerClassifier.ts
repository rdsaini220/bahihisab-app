import { normalizeBarcode } from './barcode';

export type ScannedCodeClassification =
  | {
      kind: 'smart_invoice_qr';
      raw: string;
      shortToken: string | null;
      inlineJson: Record<string, unknown> | null;
    }
  | {
      kind: 'upi_qr';
      raw: string;
    }
  | {
      kind: 'product_barcode';
      raw: string;
      barcode: string;
    }
  | {
      kind: 'unknown';
      raw: string;
    };

const SHORT_TOKEN_REGEX = /\/i\/([A-Za-z0-9_-]{6,})/;

function tryParseInlineInvoiceJson(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const jsonText = trimmed.startsWith('BH1:') ? trimmed.slice(4).trim() : trimmed;
  if (!jsonText.startsWith('{')) return null;

  try {
    const parsed = JSON.parse(jsonText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    const looksLikeInvoice =
      trimmed.startsWith('BH1:') ||
      typeof obj.schema_version === 'string' ||
      (Array.isArray(obj.items) &&
        (typeof obj.invoice_number === 'string' || typeof obj.invoice_no === 'string'));
    return looksLikeInvoice ? obj : null;
  } catch {
    return null;
  }
}

/**
 * Strictly separates BahiHisab's custom Smart Invoice JSON QR from
 * payment UPI QRs and regular retail product barcodes.
 */
export function classifyScannedCode(rawValue: string): ScannedCodeClassification {
  const raw = rawValue.trim();
  if (!raw) {
    return { kind: 'unknown', raw };
  }

  // 1. Custom BahiHisab Smart Invoice QR (URL token OR inline BH1:/JSON payload)
  const tokenMatch = raw.match(SHORT_TOKEN_REGEX);
  if (tokenMatch?.[1]) {
    return {
      kind: 'smart_invoice_qr',
      raw,
      shortToken: tokenMatch[1],
      inlineJson: null,
    };
  }

  const inlineJson = tryParseInlineInvoiceJson(raw);
  if (inlineJson || raw.startsWith('BH1:')) {
    return {
      kind: 'smart_invoice_qr',
      raw,
      shortToken: null,
      inlineJson,
    };
  }

  // 2. Payment UPI QR — never send to /products/barcode/
  if (raw.toLowerCase().startsWith('upi://')) {
    return { kind: 'upi_qr', raw };
  }

  // 3. Standard Product Barcode (EAN-13/8, UPC, Code128/39/93, ITF-14, DataMatrix, etc.)
  const barcode = normalizeBarcode(raw);
  if (barcode && barcode.length >= 4 && barcode.length <= 64 && !/\s/.test(barcode)) {
    return { kind: 'product_barcode', raw, barcode };
  }

  return { kind: 'unknown', raw };
}
