import { Router } from 'express';
import { BookingController } from '../controllers/bookingController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.post('/lock', BookingController.lockSeat);
router.post('/confirm', BookingController.confirmBooking);

export default router;
