import { Router } from 'express';
import { OrganiserController } from '../controllers/organiser.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import { organiserApplicationSchema } from '../validators/auth.validator.js';

const router = Router();

router.post(
  '/apply',
  authenticate,
  validateRequest({ body: organiserApplicationSchema }),
  OrganiserController.apply
);

router.get('/status', authenticate, OrganiserController.getMyStatus);

export const organiserRoutes = router;
