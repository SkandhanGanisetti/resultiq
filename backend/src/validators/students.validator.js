import { z } from 'zod';
import { optional } from './common.js';

const isRealPastDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date <= new Date();
};

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

const studentFields = z.object({
  enrollmentNo: z
    .string()
    .trim()
    .min(5, 'Enrollment number must be at least 5 characters')
    .max(30, 'Enrollment number can be at most 30 characters')
    .regex(/^[A-Za-z0-9-]+$/, 'Use only letters, numbers and hyphens')
    .transform((value) => value.toUpperCase()),
  fullName: z.string().trim().min(2, 'Full name is required').max(150),
  email: optional(
    z.string().trim().email('Enter a valid email address').max(150).transform((v) => v.toLowerCase())
  ),
  phone: optional(z.string().trim().regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10 to 15 digits')),
  departmentId: z.coerce
    .number({ invalid_type_error: 'Select a department' })
    .int()
    .positive('Select a department'),
  year: z.coerce.number({ invalid_type_error: 'Select a year' }).int().min(1, 'Select a year').max(6),
  semester: z.coerce
    .number({ invalid_type_error: 'Select a semester' })
    .int()
    .min(1, 'Select a semester')
    .max(12),
  dateOfBirth: optional(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
      .refine(isRealPastDate, 'Enter a valid date that is not in the future')
  ),
});

export const updateStudentSchema = studentFields;

export const createStudentSchema = studentFields
  .extend({
    createLogin: z.boolean().optional().default(false),
    password: optional(passwordSchema),
  })
  .superRefine((value, ctx) => {
    if (value.createLogin && !value.password) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['password'],
        message: 'Password is required to create a login account',
      });
    }
  });

export const listStudentsQuerySchema = z.object({
  search: optional(z.string().trim().max(100)),
  departmentId: optional(z.coerce.number().int().positive()),
  year: optional(z.coerce.number().int().min(1).max(6)),
  semester: optional(z.coerce.number().int().min(1).max(12)),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
