import { z } from 'zod';

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name must be at least 2 characters').max(100),
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters')
    .max(10, 'Code can be at most 10 characters')
    .regex(/^[A-Za-z0-9]+$/, 'Code can contain only letters and numbers')
    .transform((value) => value.toUpperCase()),
});
