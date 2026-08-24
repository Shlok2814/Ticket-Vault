import { Router } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { OrganiserController } from '../controllers/organiser.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.use(requireRole(UserRole.ADMIN));

router.get('/organisers/pending', OrganiserController.getPending);
router.post('/organisers/:id/approve', OrganiserController.approve);
router.post('/organisers/:id/reject', OrganiserController.reject);

export const adminRoutes = router;
