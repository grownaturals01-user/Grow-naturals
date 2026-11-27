import { Request, Response, NextFunction } from 'express';

type Validator = (body: Record<string, unknown>) => string | null;

export const validate = (validator: Validator) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const error = validator(req.body);
    if (error) {
      res.status(400).json({ success: false, message: error });
      return;
    }
    next();
  };
