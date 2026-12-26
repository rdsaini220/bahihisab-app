import type { KeyboardTypeOptions } from 'react-native';

export interface SanitizeOptions {
  /** Explicit override: if true, all spaces are stripped; if false, spaces allowed (except leading) */
  noSpaces?: boolean;
  /** Field name in form (e.g. 'amount', 'phone', 'mobile', 'email', 'identifier', 'barcode', 'coupon') */
  fieldName?: string;
  /** React Native KeyboardType */
  keyboardType?: KeyboardTypeOptions;
  /** Optional max length cap */
  maxLength?: number;
}

const UNSAFE_HTML_PATTERNS = [
  /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|base|form)\b/i,
  /\b(javascript|vbscript)\s*:/i,
  /\bdata\s*:\s*text\/html/i,
  /\bon(error|load|click|mouseover|focus|blur|submit|input|change|keydown|keyup)\s*=/i,
];

const CONTROL_CHARS_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

/**
 * Detect script / HTML injection / event-handler payloads before API submit.
 */
export function hasUnsafeContent(text: string): boolean {
  if (!text) return false;
  return UNSAFE_HTML_PATTERNS.some((re) => re.test(text));
}

/**
 * Validate a plain-text form value against min/max bounds and anti-XSS rules.
 * Returns an error string if invalid, or null if valid.
 */
export function validateSafeText(
  value: string,
  opts: { label: string; min?: number; max: number; required?: boolean }
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return opts.required ? `${opts.label} is required.` : null;
  }
  if (hasUnsafeContent(trimmed)) {
    return `${opts.label} cannot contain HTML or script tags.`;
  }
  if (opts.min && trimmed.length < opts.min) {
    return `${opts.label} must be at least ${opts.min} characters.`;
  }
  if (trimmed.length > opts.max) {
    return `${opts.label} must not exceed ${opts.max} characters.`;
  }
  return null;
}

/**
 * Checks whether a field should disallow all spaces (start, middle, end).
 */
export function shouldDisallowAllSpaces(options: SanitizeOptions): boolean {
  if (options.noSpaces !== undefined) {
    return options.noSpaces;
  }

  const { fieldName, keyboardType } = options;

  if (
    keyboardType === 'numeric' ||
    keyboardType === 'number-pad' ||
    keyboardType === 'phone-pad' ||
    keyboardType === 'decimal-pad' ||
    keyboardType === 'email-address'
  ) {
    return true;
  }

  if (fieldName) {
    const lower = fieldName.toLowerCase().trim();
    if (
      lower === 'amount' ||
      lower === 'phone' ||
      lower === 'mobile' ||
      lower === 'email' ||
      lower === 'identifier' ||
      lower === 'barcode' ||
      lower === 'sku' ||
      lower === 'coupon' ||
      lower === 'gstin' ||
      lower === 'upi'
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Global input sanitization rule for BahiHisab:
 * 1. Strips null bytes & invisible control characters.
 * 2. Strips leading spaces (and ALL spaces for numeric/phone/email/barcode/coupon/gstin/upi).
 * 3. Strips raw `<` / `>` angle brackets to prevent accidental HTML markup.
 * 4. Optionally enforces maxLength.
 */
export function sanitizeInputText(text: string, options: SanitizeOptions = {}): string {
  if (!text) return '';

  let clean = text.replace(CONTROL_CHARS_RE, '').replace(/[<>]/g, '');

  if (shouldDisallowAllSpaces(options)) {
    clean = clean.replace(/\s+/g, '');
  } else {
    clean = clean.replace(/^\s+/, '');
  }

  if (typeof options.maxLength === 'number' && options.maxLength > 0) {
    clean = clean.slice(0, options.maxLength);
  }

  return clean;
}
