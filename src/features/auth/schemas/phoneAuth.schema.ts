import { z } from 'zod';

export const phoneLoginSchema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length === 10, {
      message: 'Please enter a valid 10-digit mobile number.',
    }),
});

export type PhoneLoginFormValues = z.infer<typeof phoneLoginSchema>;
