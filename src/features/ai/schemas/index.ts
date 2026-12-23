import * as z from 'zod';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';

export const aiChatPromptSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(
      VALIDATION_LIMITS.AI_MAX_PROMPT_LENGTH,
      `Prompt cannot exceed ${VALIDATION_LIMITS.AI_MAX_PROMPT_LENGTH} characters`
    ),
});

export type AIChatPromptValues = z.infer<typeof aiChatPromptSchema>;
