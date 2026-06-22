import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { BookingService } from '../services/bookingService';

export class BookingController {
  static async lockSeat(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { scheduleId, seatNumber } = req.body;
      const userId = req.user?.userId;

      if (!scheduleId || !seatNumber || !userId) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'scheduleId and seatNumber are required.',
          traceId: req.traceId
        });
      }

      const lock = await BookingService.lockSeat(scheduleId, seatNumber, userId);
      res.status(200).json({
        success: true,
        data: lock
      });
    } catch (error) {
      next(error);
    }
  }

  static async confirmBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { bookingId, scheduleId, seatNumbers } = req.body;
      const userId = req.user?.userId;

      if (!bookingId || !scheduleId || !seatNumbers || !userId) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'bookingId, scheduleId, and seatNumbers are required.',
          traceId: req.traceId
        });
      }

      const booking = await BookingService.confirmBooking(bookingId, userId, scheduleId, seatNumbers);
      res.status(200).json({
        success: true,
        data: booking
      });
    } catch (error) {
      next(error);
    }
  }
}
