import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

export interface ValidatedRequest<T> extends Request {
  validatedBody: T;
}

export function validateBody<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.format() });
    }

    (req as ValidatedRequest<T>).validatedBody = parsed.data;
    return next();
  };
}

// Alias for validate
export const validate = validateBody;
