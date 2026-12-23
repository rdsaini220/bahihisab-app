/**
 * Barcode normalization & basic format helpers for POS camera scanning.
 */

const BARCODE_SAFE_REGEX = /^[A-Za-z0-9\-_]{3,64}$/;

export function normalizeBarcode(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().replace(/\s+/g, '');
}

export function isValidBarcode(raw?: string | null): boolean {
  const clean = normalizeBarcode(raw);
  return BARCODE_SAFE_REGEX.test(clean);
}
