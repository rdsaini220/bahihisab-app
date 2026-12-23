import * as z from 'zod';
import {
  changePasswordSchema,
  emailSchema,
  phoneSchema,
  otpSchema,
  personalInfoSchema,
  verificationOtpSchema,
  deleteAccountSchema,
} from '../schemas';

export type ContactType = 'email' | 'phone';
export type Step = 'SELECT' | 'INPUT' | 'OTP';

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
export type EmailForm = z.infer<typeof emailSchema>;
export type PhoneForm = z.infer<typeof phoneSchema>;
export type OtpForm = z.infer<typeof otpSchema>;
export type PersonalInfoFormValues = z.infer<typeof personalInfoSchema>;
export type VerificationOtpFormValues = z.infer<typeof verificationOtpSchema>;
export type DeleteAccountFormValues = z.infer<typeof deleteAccountSchema>;

export interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'email' | 'phone';
  identifier: string;
}

export * from './dpdp.types';
