import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { PaymentService } from '../services/paymentService';

export class PaymentController {
  static async processCharge(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { bookingId, amount, method } = req.body;
      const userId = req.user?.userId;

      if (!bookingId || !amount || !method || !userId) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'bookingId, amount, and method are required.',
          traceId: req.traceId
        });
      }

      const payment = await PaymentService.processCharge(bookingId, userId, amount, method);
      res.status(200).json({
        success: true,
        data: payment
      });
    } catch (error) {
      next(error);
    }
  }
}
