import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Email or enrollment number is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['admin', 'student'], {
    errorMap: () => ({ message: 'Role must be admin or student' }),
  }),
});

export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(100),
  fullName: z.string().trim().min(2, 'Full name is required').max(150),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  role: z.enum(['admin', 'student']),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/[0-9]/, 'Password must contain a number'),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: 'The new password must be different from the current one',
    path: ['newPassword'],
  });
