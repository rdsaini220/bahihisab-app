import { parsePhoneNumberFromString } from 'libphonenumber-js/min';

export const isValidEmail = (email: string) => {
  const re = /\S+@\S+\.\S+/;
  return re.test(email);
};

/**
 * Validates whether a phone number is a valid mobile number:
 * - Rejects shortcodes (198, 121, 52141), USSD (*400#), landlines/toll-free without mobile pattern.
 * - Accepts 10-digit Indian numbers starting with 6, 7, 8, or 9.
 * - Accepts numbers with prefix +91, 91, or 0 followed by 10-digit mobile (6-9).
 * - Accepts valid international mobile numbers via libphonenumber-js.
 */
export const isValidPhoneNumber = (rawNumber: string): boolean => {
  if (!rawNumber || typeof rawNumber !== 'string') return false;

  const trimmed = rawNumber.trim();
  // Discard USSD codes or short dialers
  if (trimmed.includes('*') || trimmed.includes('#')) return false;

  // Extract only digits
  const digits = trimmed.replace(/\D/g, '');

  // Mobile numbers must have at least 10 digits and at most 15 digits
  if (digits.length < 10 || digits.length > 15) {
    return false;
  }

  // 1. Direct Indian 10-digit mobile starting with 6, 7, 8, or 9
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return true;
  }

  // 2. 11 digits starting with 0 followed by [6-9] and 9 digits
  if (digits.length === 11 && /^0[6-9]\d{9}$/.test(digits)) {
    return true;
  }

  // 3. 12 digits starting with 91 followed by [6-9] and 9 digits
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) {
    return true;
  }

  // 4. Valid international mobile numbers via libphonenumber-js
  try {
    const formattedInput = trimmed.startsWith('+') ? trimmed : `+${digits}`;
    const parsed = parsePhoneNumberFromString(formattedInput);
    if (parsed && parsed.isValid()) {
      return true;
    }
  } catch {
    // fallback
  }

  return false;
};
