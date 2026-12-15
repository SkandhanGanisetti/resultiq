import { z } from 'zod';
import { optional } from './common.js';

export const subjectSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters')
    .max(20, 'Code can be at most 20 characters')
    .regex(/^[A-Za-z0-9-]+$/, 'Use only letters, numbers and hyphens')
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2, 'Subject name must be at least 2 characters').max(150),
  // Empty means a common subject that belongs to no single department.
  departmentId: optional(z.coerce.number({ invalid_type_error: 'Select a department' }).int().positive()),
});

export const listSubjectsQuerySchema = z.object({
  search: optional(z.string().trim().max(100)),
  departmentId: optional(z.coerce.number().int().positive()),
});
