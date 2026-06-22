import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const traceId = (req.headers['x-trace-id'] as string) || (req.headers['x-request-id'] as string) || uuidv4();
  (req as any).traceId = traceId;
  res.setHeader('x-trace-id', traceId);
  next();
};
