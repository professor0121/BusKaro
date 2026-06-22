import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { TicketService } from '../services/ticketService';
import { AppError } from '../utils/errors';

export class TicketController {
  static async generateTicket(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { bookingId, seatNumber, scheduleId } = req.body;
      const userId = req.user?.userId;

      if (!bookingId || !seatNumber || !scheduleId || !userId) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'bookingId, seatNumber, and scheduleId are required.',
          traceId: req.traceId
        });
      }

      const ticket = await TicketService.generateTicket(bookingId, userId, seatNumber, scheduleId);
      res.status(200).json({
        success: true,
        data: ticket
      });
    } catch (error) {
      next(error);
    }
  }

  static async validateTicket(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { qrCodeData } = req.body;

      if (!qrCodeData) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'qrCodeData is required.',
          traceId: req.traceId
        });
      }

      const payload = await TicketService.validateQR(qrCodeData);
      res.status(200).json({
        success: true,
        data: {
          valid: true,
          ticket: payload
        }
      });
    } catch (error: any) {
      next(new AppError(400, 'INVALID_QR', error.message || 'The provided QR code is invalid.'));
    }
  }
}
