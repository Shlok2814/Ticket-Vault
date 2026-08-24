import { Router } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { VenueController } from '../controllers/venue.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import {
  createVenueSchema,
  createSeatLayoutSchema,
  duplicateLayoutSchema
} from '../validators/venue.validator.js';

const router = Router();

router.get('/venues', VenueController.list);
router.get('/venues/:id', VenueController.getById);
router.get('/layouts/:id', VenueController.getLayoutById);

router.post(
  '/venues',
  authenticate,
  requireRole(UserRole.ADMIN),
  validateRequest({ body: createVenueSchema }),
  VenueController.create
);

router.post(
  '/venues/:venueId/layouts',
  authenticate,
  requireRole(UserRole.ADMIN),
  validateRequest({ body: createSeatLayoutSchema }),
  VenueController.createLayout
);

router.post(
  '/layouts/:id/duplicate',
  authenticate,
  requireRole(UserRole.ADMIN),
  validateRequest({ body: duplicateLayoutSchema }),
  VenueController.duplicateLayout
);

router.delete(
  '/layouts/:id',
  authenticate,
  requireRole(UserRole.ADMIN),
  VenueController.deleteLayout
);

export const venueRoutes = router;
