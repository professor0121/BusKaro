import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { TrackingService } from '../services/trackingService';
import { AppError } from '../utils/errors';

export class TrackingController {
  static async updateLocation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { busId, latitude, longitude, speed, heading } = req.body;

      if (!busId || latitude === undefined || longitude === undefined) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'busId, latitude, and longitude are required.',
          traceId: req.traceId
        });
      }

      const update = await TrackingService.updateLocation(busId, latitude, longitude, speed || 0, heading || 0);
      res.status(200).json({
        success: true,
        data: update
      });
    } catch (error) {
      next(error);
    }
  }

  static async getLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { busId } = req.query;

      if (!busId) {
        return res.status(400).json({
          success: false,
          errorCode: 'BAD_REQUEST',
          message: 'busId query parameter is required.',
          traceId: (req as any).traceId
        });
      }

      const location = await TrackingService.getLocation(busId as string);
      if (!location) {
        throw new AppError(404, 'LOCATION_NOT_FOUND', `No location update found for busId: ${busId}`);
      }

      res.status(200).json({
        success: true,
        data: location
      });
    } catch (error) {
      next(error);
    }
  }
}
