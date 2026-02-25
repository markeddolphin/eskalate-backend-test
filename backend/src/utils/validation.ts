import { z } from 'zod';

const nameSchema = z
  .string()
  .min(1, 'Name is required')
  .regex(/^[a-zA-Z\s]+$/, 'Name must contain only alphabets and spaces');

const emailSchema = z.string().min(1, 'Email is required').email('Invalid email format');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

const roleSchema = z.enum(['author', 'reader'], { required_error: 'Role must be author or reader' });

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: strongPasswordSchema,
  role: roleSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const createArticleSchema = z.object({
  title: z.string().min(1, 'Title is required').max(150, 'Title must be 1-150 characters'),
  content: z.string().min(50, 'Content must be at least 50 characters'),
  category: z.string().min(1, 'Category is required'),
  status: z.enum(['Draft', 'Published']).optional().default('Draft'),
});

export const updateArticleSchema = z.object({
  title: z.string().min(1).max(150).optional(),
  content: z.string().min(50).optional(),
  category: z.string().min(1).optional(),
  status: z.enum(['Draft', 'Published']).optional(),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid article ID'),
});

export const queryArticlesSchema = z.object({
  category: z.string().optional(),
  author: z.string().optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  size: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const queryAuthorDashboardSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  size: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export const queryArticlesMeSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  size: z.coerce.number().int().min(1).max(100).optional().default(10),
  includeDeleted: z.coerce.boolean().optional().default(false),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type QueryArticlesInput = z.infer<typeof queryArticlesSchema>;
export type QueryAuthorDashboardInput = z.infer<typeof queryAuthorDashboardSchema>;
export type QueryArticlesMeInput = z.infer<typeof queryArticlesMeSchema>;
