import { Request, Response, NextFunction } from 'express';
import { ZodSchema, type ZodIssue } from 'zod';
import { sendError } from '../utils/response';

function formatValidationErrors(errors: ZodIssue[], context: string): string[] {
  return errors.map((e) => {
    const path = e.path.length ? e.path.join('.') : context;
    return `${path}: ${e.message}`;
  });
}

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return sendError(res, 'Validation failed', formatValidationErrors(result.error.errors, 'body'), 400);
    }
    (req as Request & { validated: T }).validated = result.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return sendError(res, 'Validation failed', formatValidationErrors(result.error.errors, 'query'), 400);
    }
    (req as Request & { validated: T }).validated = result.data;
    next();
  };
}

export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return sendError(res, 'Validation failed', formatValidationErrors(result.error.errors, 'params'), 400);
    }
    (req as Request & { validated: T }).validated = result.data;
    next();
  };
}
