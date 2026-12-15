import { z } from 'zod';
import { optional } from './common.js';

const academicYear = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}$/, 'Use the format 2026-27')
  .refine(
    (value) => (Number(value.slice(0, 4)) + 1) % 100 === Number(value.slice(5)),
    'The second year must follow the first (for example 2026-27)'
  );

const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const subjectRow = z
  .object({
    subjectId: z.coerce.number({ invalid_type_error: 'Select a subject' }).int().positive('Select a subject'),
    maxMarks: z.coerce
      .number({ invalid_type_error: 'Enter the maximum marks' })
      .int('Use a whole number')
      .min(1, 'Must be at least 1')
      .max(1000, 'Must be at most 1000'),
    passingMarks: z.coerce
      .number({ invalid_type_error: 'Enter the passing marks' })
      .int('Use a whole number')
      .min(0, 'Cannot be negative')
      .max(1000, 'Must be at most 1000'),
  })
  .refine((row) => row.passingMarks <= row.maxMarks, {
    message: 'Passing marks cannot exceed maximum marks',
    path: ['passingMarks'],
  });

export const examSchema = z
  .object({
    name: z.string().trim().min(2, 'Exam name must be at least 2 characters').max(150),
    academicYear,
    semester: z.coerce
      .number({ invalid_type_error: 'Select a semester' })
      .int()
      .min(1, 'Select a semester')
      .max(12),
    examDate: optional(
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
        .refine(isRealDate, 'Enter a valid date')
    ),
    status: z.enum(['draft', 'published']).optional().default('draft'),
    subjects: z.array(subjectRow).min(1, 'Add at least one subject'),
  })
  .superRefine((value, ctx) => {
    const seen = new Set();
    value.subjects.forEach((row, index) => {
      if (seen.has(row.subjectId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['subjects', index, 'subjectId'],
          message: 'This subject is already added',
        });
      }
      seen.add(row.subjectId);
    });
  });

export const examStatusSchema = z.object({
  status: z.enum(['draft', 'published'], {
    errorMap: () => ({ message: 'Status must be draft or published' }),
  }),
});

export const listExamsQuerySchema = z.object({
  search: optional(z.string().trim().max(100)),
  status: optional(z.enum(['draft', 'published'])),
  semester: optional(z.coerce.number().int().min(1).max(12)),
  academicYear: optional(z.string().trim().max(9)),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
