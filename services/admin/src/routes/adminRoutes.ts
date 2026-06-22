import { Router } from 'express';
import { AdminController } from '../controllers/adminController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(requireRole(['ADMIN']));

router.get('/dashboard', AdminController.getDashboard);

export default router;
