import * as z from 'zod';
import { PAYMENT_METHODS_VALUES, TRANSACTION_TYPE_VALUES } from '../constants';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';

// ✅ Enum values from constants
export enum TransactionSource {
    MANUAL = "MANUAL",
    IMPORTED_DATA = "IMPORTED_DATA",
    AI_AGENT = "AI_AGENT",
    OCR_PARSER = "OCR_PARSER",
    DEBT_REMINDER = "DEBT_REMINDER",
}

export const TRANSACTION_SOURCE_VALUES = ['MANUAL', 'IMPORTED_DATA', 'AI_AGENT', 'OCR_PARSER', 'DEBT_REMINDER'] as const;

const SPLIT_METHOD_ENUM = ['EQUAL', 'EXACT', 'PERCENTAGE', 'SHARES', 'ADJUSTMENT'] as const;

export const amountInputSchema = z.string().regex(/^\d+(\.\d{1,2})?$/, 'Please enter a valid amount (max 2 decimal places)');

export const transactionSchema = z.object({
    title: z.string().min(1, 'Title is required').max(VALIDATION_LIMITS.MAX_TRANSACTION_TITLE_LENGTH, `Title must be at most ${VALIDATION_LIMITS.MAX_TRANSACTION_TITLE_LENGTH} characters`),
    amount: z.number().positive('Amount must be greater than 0').refine(
        (val) => Number.isFinite(val) && Math.round(val * 100) / 100 === val,
        'Amount can have up to 2 decimal places'
    ),
    description: z.string().max(VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH, `Description must be at most ${VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH} characters`).optional().nullable(),
    group_id: z.string().min(1, 'Group is required'),
    currency: z.string(),
    category: z.string().optional().nullable(),
    date: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date format",
    }),
    paid_by: z.array(z.object({
        user_id: z.string().min(1),
        amount: z.number().min(0)
    })).min(1, 'At least one payer is required'),
    split_details: z.array(z.object({
        user_id: z.string().min(1),
        owed_amount: z.number().min(0),
        percentage: z.number().min(0).max(100).optional().nullable(),
        split_method: z.enum(SPLIT_METHOD_ENUM)
    })).min(1, 'At least one person in split is required'),
    transaction_type: z.enum(TRANSACTION_TYPE_VALUES),
    payment_method: z.enum(PAYMENT_METHODS_VALUES),
    attachment_ids: z.array(z.string()),
    source: z.enum(TRANSACTION_SOURCE_VALUES).optional().default('MANUAL')
});

// ✅ Type Export
export type TransactionFormValues = z.infer<typeof transactionSchema>;
