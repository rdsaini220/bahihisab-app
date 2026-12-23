import type { KeyboardTypeOptions } from 'react-native';

export interface SanitizeOptions {
  /** Explicit override: if true, all spaces are stripped; if false, spaces allowed (except leading) */
  noSpaces?: boolean;
  /** Field name in form (e.g. 'amount', 'phone', 'mobile', 'email', 'identifier') */
  fieldName?: string;
  /** React Native KeyboardType */
  keyboardType?: KeyboardTypeOptions;
}

/**
 * Checks whether a field should disallow all spaces (start, middle, end).
 * In BahiHisab, this applies strictly to:
 * - Numeric / Phone / Decimal / Email keyboards
 * - Form fields: 'amount', 'phone', 'mobile', 'email', 'identifier'
 */
export function shouldDisallowAllSpaces(options: SanitizeOptions): boolean {
  if (options.noSpaces !== undefined) {
    return options.noSpaces;
  }

  const { fieldName, keyboardType } = options;

  // Numeric, phone, decimal, and email keyboard types should never contain any spaces
  if (
    keyboardType === 'numeric' ||
    keyboardType === 'number-pad' ||
    keyboardType === 'phone-pad' ||
    keyboardType === 'decimal-pad' ||
    keyboardType === 'email-address'
  ) {
    return true;
  }

  // Field names matching specific identifiers in BahiHisab that never allow spaces
  if (fieldName) {
    const lower = fieldName.toLowerCase().trim();
    if (
      lower === 'amount' ||
      lower === 'phone' ||
      lower === 'mobile' ||
      lower === 'email' ||
      lower === 'identifier'
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Global input sanitization rule for BahiHisab:
 * 1. NO input field ever allows leading spaces.
 * 2. Amount, Phone, Email, and Identifier fields do not allow ANY spaces.
 * 3. Text fields like Name, Title, and Description allow spaces between words.
 */
export function sanitizeInputText(text: string, options: SanitizeOptions = {}): string {
  if (!text) return '';

  if (shouldDisallowAllSpaces(options)) {
    // Strip all spaces everywhere (start, middle, end)
    return text.replace(/\s+/g, '');
  }

  // Strip leading spaces only
  return text.replace(/^\s+/, '');
}
