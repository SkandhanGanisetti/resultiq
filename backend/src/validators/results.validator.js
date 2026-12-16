import { z } from 'zod';
import { optional } from './common.js';

const examId = z.coerce
  .number({ invalid_type_error: 'examId is required' })
  .int()
  .positive('examId is required');

export const studentResultParamsSchema = z.object({
  studentId: z.coerce.number({ invalid_type_error: 'Invalid student' }).int().positive('Invalid student'),
});

export const studentResultQuerySchema = z.object({ examId });

export const classSummaryQuerySchema = z.object({
  examId,
  departmentId: optional(z.coerce.number().int().positive()),
  year: optional(z.coerce.number().int().min(1).max(6)),
  semester: optional(z.coerce.number().int().min(1).max(12)),
});

export const myExamParamsSchema = z.object({ examId });
