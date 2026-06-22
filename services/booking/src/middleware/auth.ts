import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthPayload, UserRole } from 'shared-types';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
  traceId?: string;
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      errorCode: 'UNAUTHORIZED',
      message: 'No authorization token provided',
      traceId: (req as any).traceId
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const userId = decoded.sub || decoded.userId;
    const role = decoded.user_metadata?.role || decoded.role || 'USER';
    const email = decoded.email;
    (req as any).user = { userId, email, role };
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      errorCode: 'INVALID_TOKEN',
      message: 'Invalid or expired token',
      traceId: (req as any).traceId
    });
  }
};

export const requireRole = (roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as AuthPayload;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        errorCode: 'FORBIDDEN',
        message: 'Insufficient permissions for this resource',
        traceId: (req as any).traceId
      });
    }
    next();
  };
};
