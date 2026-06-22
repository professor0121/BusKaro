import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { NotificationService } from '../services/notificationService';

export class NotificationController {
  static async sendNotification(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { recipient, channel, title, body } = req.body;

      if (!recipient || !channel || !title || !body) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'recipient, channel, title, and body are required.',
          traceId: req.traceId
        });
      }

      const result = await NotificationService.sendNotification({ recipient, channel, title, body });
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}
