import * as z from 'zod';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';

import { commonValidations } from '@/core/utils/validators';

export const changePasswordSchema = z
  .object({
    old_password: commonValidations.currentPassword,
    new_password: commonValidations.password,
    confirm_password: z.string().min(8, 'Please confirm your new password'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "New passwords don't match",
    path: ['confirm_password'],
  });

export const emailSchema = z.object({
  new_email: commonValidations.email,
  password: commonValidations.currentPassword,
});

export const phoneSchema = z.object({
  new_phone: commonValidations.phone,
  password: commonValidations.currentPassword,
});

export const otpSchema = z.object({
  otp_code: z
    .string()
    .length(4, 'OTP must be exactly 4 digits')
    .regex(/^\d+$/, 'Only numbers allowed'),
});

export const personalInfoSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(
      VALIDATION_LIMITS.MAX_NAME_LENGTH,
      `Name must be at most ${VALIDATION_LIMITS.MAX_NAME_LENGTH} characters`
    )
    .trim(),
});

export const verificationOtpSchema = z.object({
  otp_code: z.string().length(4, 'OTP must be 4 digits').regex(/^\d+$/, 'Numbers only'),
});
export type VerificationOtpSchemaType = typeof verificationOtpSchema;

export const deleteAccountSchema = z.object({
  password: z.string().optional(),
  confirmation_text: z.string().refine((val) => val.trim() === 'DELETE', {
    message: 'You must type "DELETE" to confirm',
  }),
  reason: z.string().max(200, 'Reason cannot exceed 200 characters').optional(),
});
export type DeleteAccountFormValues = z.infer<typeof deleteAccountSchema>;
