import { z } from 'zod';
import { optional } from './common.js';

export const marksSheetQuerySchema = z.object({
  departmentId: optional(z.coerce.number().int().positive()),
  year: optional(z.coerce.number().int().min(1).max(6)),
  semester: optional(z.coerce.number().int().min(1).max(12)),
  search: optional(z.string().trim().max(100)),
});

const entrySchema = z.object({
  studentId: z.coerce.number({ invalid_type_error: 'Invalid student' }).int().positive(),
  examSubjectId: z.coerce.number({ invalid_type_error: 'Invalid subject' }).int().positive(),
  marksObtained: z.number({ invalid_type_error: 'Marks must be a number' }).nullable().optional(),
  isAbsent: z.boolean().optional().default(false),
});

export const saveMarksSchema = z.object({
  entries: z
    .array(entrySchema)
    .min(1, 'There is nothing to save')
    .max(5000, 'Too many entries in one request'),
});

export const importMarksSchema = z.object({
  csv: z
    .string({ required_error: 'CSV text is required', invalid_type_error: 'CSV text is required' })
    .min(1, 'The file is empty')
    .max(900000, 'The file is too large'),
});
