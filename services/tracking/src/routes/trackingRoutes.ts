import { Router } from 'express';
import { TrackingController } from '../controllers/trackingController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// Location queries are open/publicly accessible
router.get('/location', TrackingController.getLocation);

// Location updates require a CONDUCTOR role
router.post('/update', authenticate, requireRole(['CONDUCTOR']), TrackingController.updateLocation);

export default router;
