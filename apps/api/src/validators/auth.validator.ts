import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().min(2, 'Name must be at least 2 characters long'),
  organizationName: z.string().optional(),
  description: z.string().optional()
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

export const organiserApplicationSchema = z.object({
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters long'),
  contactEmail: z.string().email('Invalid contact email address'),
  description: z.string().min(10, 'Description must be at least 10 characters long')
});

export const applicationDecisionSchema = z.object({
  reason: z.string().optional()
});
