import * as z from 'zod';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';

export const createGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required').max(VALIDATION_LIMITS.MAX_NAME_LENGTH, `Name must be at most ${VALIDATION_LIMITS.MAX_NAME_LENGTH} characters`),
  description: z.string().max(VALIDATION_LIMITS.MAX_DESCRIPTION_LENGTH, `Description must be at most ${VALIDATION_LIMITS.MAX_DESCRIPTION_LENGTH} characters`).optional(),
  group_type: z.enum(['SHARED', 'FRIEND']),
  currency: z.string().min(1, 'Base currency is required'),
  organization_id: z.string().optional(),
  members: z
    .array(
      z.object({
        phone: z
          .string()
          .min(5, 'Phone number is too short')
          .max(VALIDATION_LIMITS.MAX_PHONE_LENGTH, `Phone number must be at most ${VALIDATION_LIMITS.MAX_PHONE_LENGTH} digits`)
          .refine(
            (val) =>
              val.startsWith('virtual_') ||
              /^\+?[1-9]\d{1,14}$/.test(val.replace(/[\s-]/g, '')),
            { message: 'Invalid phone number format' }
          ),
        name: z.string().min(1, 'Member name is required').max(VALIDATION_LIMITS.MAX_NAME_LENGTH, `Name must be at most ${VALIDATION_LIMITS.MAX_NAME_LENGTH} characters`),
      })
    )
    .optional(),
});

export type CreateGroupFormValues = z.infer<typeof createGroupSchema>;
