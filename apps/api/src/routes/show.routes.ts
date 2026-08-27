import { Router } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { ShowController } from '../controllers/show.controller.js';
import { authenticate, optionalAuthenticate, requireRole } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import { createShowSchema, updateShowSchema } from '../validators/event.validator.js';

const router = Router();

router.get('/', optionalAuthenticate, ShowController.list);
router.get('/:id', ShowController.getById);

router.post(
  '/',
  authenticate,
  requireRole(UserRole.ORGANISER, UserRole.ADMIN),
  validateRequest({ body: createShowSchema }),
  ShowController.create
);

router.put(
  '/:id',
  authenticate,
  requireRole(UserRole.ORGANISER, UserRole.ADMIN),
  validateRequest({ body: updateShowSchema }),
  ShowController.update
);

router.post(
  '/:id/cancel',
  authenticate,
  requireRole(UserRole.ORGANISER, UserRole.ADMIN),
  ShowController.cancel
);

router.get(
  '/:id/analytics',
  authenticate,
  requireRole(UserRole.ORGANISER, UserRole.ADMIN),
  ShowController.getAnalytics
);

export const showRoutes = router;
