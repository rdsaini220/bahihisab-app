import { z } from 'zod';

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Returns an immediate user-facing validation error for an Indian mobile number.
 * - First digit must be 6, 7, 8, or 9 (checked immediately as user types).
 * - Full number must be exactly 10 digits.
 */
export function getIndianMobileError(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (!/^[6-9]/.test(digits)) {
    return 'Invalid mobile number';
  }
  if (digits.length < 10) {
    return 'Invalid mobile number';
  }
  return null;
}

export const phoneLoginSchema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), {
      message: 'Invalid mobile number',
    }),
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: 'Please accept the Terms & Privacy Policy to continue.',
  }),
});

export type PhoneLoginFormValues = z.infer<typeof phoneLoginSchema>;
