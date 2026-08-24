import { Router } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { EventController } from '../controllers/event.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import { createEventSchema } from '../validators/event.validator.js';

const router = Router();

router.get('/', EventController.list);
router.get('/:id', EventController.getById);

router.post(
  '/',
  authenticate,
  requireRole(UserRole.ORGANISER, UserRole.ADMIN),
  validateRequest({ body: createEventSchema }),
  EventController.create
);

export const eventRoutes = router;
