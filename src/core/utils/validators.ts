import * as z from 'zod';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';

export const REGEX = {
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  PHONE: /^(\+\d{1,4}[1-9]\d{9}|[6-9]\d{9})$/,
  IDENTIFIER: /^([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\+\d{1,4}[1-9]\d{9}|\d{10})$/,
  PASSWORD: /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/,
};

export const commonValidations = {
  email: z
    .string()
    .min(1, 'Email is required')
    .max(VALIDATION_LIMITS.MAX_EMAIL_LENGTH, `Email must be at most ${VALIDATION_LIMITS.MAX_EMAIL_LENGTH} characters`)
    .email('Invalid email address')
    .regex(REGEX.EMAIL, 'Invalid email format'),

  phone: z
    .string()
    .min(10, 'Please enter a valid phone number')
    .max(VALIDATION_LIMITS.MAX_PHONE_LENGTH, `Phone number must be at most ${VALIDATION_LIMITS.MAX_PHONE_LENGTH} characters`)
    .regex(REGEX.PHONE, 'Please enter a valid phone number'),

  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .regex(
      REGEX.PASSWORD,
      'Password must contain at least one uppercase letter, one number and one special character'
    ),

  loginPassword: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .regex(
      REGEX.PASSWORD,
      'Password must contain at least one uppercase letter, one number and one special character'
    ),

  currentPassword: z
    .string()
    .min(1, 'Current password is required')
    .min(8, 'Password must be at least 8 characters')
    .regex(
      REGEX.PASSWORD,
      'Password must contain at least one uppercase letter, one number and one special character'
    ),

  identifier: z
    .string()
    .max(VALIDATION_LIMITS.MAX_EMAIL_LENGTH, `Input too long`)
    .regex(REGEX.IDENTIFIER, "Please enter a valid email or phone number"),
};
