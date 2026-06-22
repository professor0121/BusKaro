import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthService } from '../services/authService';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          errorCode: 'INVALID_CREDENTIALS',
          message: 'Email and password are required',
          traceId: (req as any).traceId
        });
      }

      const userPayload = await AuthService.validateUser(email, password);
      const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '1d' });

      res.status(200).json({
        success: true,
        data: {
          token,
          user: userPayload
        }
      });
    } catch (error) {
      next(error);
    }
  }
}
