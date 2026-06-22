import { Router } from 'express';
import { TicketController } from '../controllers/ticketController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Standard ticket generation (authenticated users can generate their tickets)
router.post('/generate', TicketController.generateTicket);

// Validate QR endpoint (only ADMIN or CONDUCTOR can validate QR)
router.post('/validate', requireRole(['ADMIN', 'CONDUCTOR']), TicketController.validateTicket);

export default router;
