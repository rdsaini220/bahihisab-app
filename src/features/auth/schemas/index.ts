import * as z from 'zod';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';

import { commonValidations } from '@/core/utils/validators';

export const loginSchema = z.object({
  identifier: commonValidations.identifier,
  password: commonValidations.password,
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(
      VALIDATION_LIMITS.MAX_NAME_LENGTH,
      `Name must be at most ${VALIDATION_LIMITS.MAX_NAME_LENGTH} characters`
    ),
  email: commonValidations.email,
  password: commonValidations.password,
  phone: commonValidations.phone,
  country_iso: z.string().optional(),
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: 'You must confirm you are 18+ and accept the Terms & Privacy Policy.',
  }),
  policy_version: z.string().optional(),
});
export type SignupFormValues = z.infer<typeof signupSchema>;

export const otpSchema = z.object({
  otp: z
    .string()
    .length(4, 'OTP must be exactly 4 digits')
    .regex(/^\d{4}$/, 'OTP must contain only numbers'),
});
export type OtpFormValues = z.infer<typeof otpSchema>;

export const requestOtpSchema = z.object({
  identifier: commonValidations.identifier,
});
export type RequestOtpFormValues = z.infer<typeof requestOtpSchema>;

export const resetPasswordSchema = z
  .object({
    otp_code: z
      .string()
      .length(4, 'OTP must be exactly 4 digits')
      .regex(/^\d{4}$/, 'OTP must contain only numbers'),
    new_password: commonValidations.password,
    confirm_password: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords don't match",
    path: ['confirm_password'],
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
