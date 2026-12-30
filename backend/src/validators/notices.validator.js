import { z } from 'zod';
import { optional } from './common.js';

export const NOTICE_CATEGORIES = ['general', 'result', 'exam', 'schedule', 'urgent'];

// Accepts YYYY-MM-DD and rejects dates that do not exist, such as 2026-02-31.
const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const noticeSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title can be at most 150 characters'),
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(5, 'Message must be at least 5 characters')
    .max(2000, 'Message can be at most 2000 characters'),
  category: z.enum(NOTICE_CATEGORIES, { errorMap: () => ({ message: 'Choose a valid category' }) }).default('general'),
  isPinned: z.boolean().default(false),
  // Empty means the notice never expires.
  expiresOn: optional(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
      .refine(isRealDate, 'Enter a valid date')
  ),
});
