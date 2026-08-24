import { Router } from 'express';
import { WaitlistController } from '../controllers/waitlist.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/join', authenticate, WaitlistController.join);
router.get('/status', authenticate, WaitlistController.getStatus);
router.get('/my-entries', authenticate, WaitlistController.listMyWaitlists);
router.post('/leave', authenticate, WaitlistController.leave);
router.get('/shows/:showId/depth', WaitlistController.getDepth);
router.post('/offers/:offerId/accept', authenticate, WaitlistController.acceptOffer);
router.post('/offers/:offerId/reject', authenticate, WaitlistController.rejectOffer);

export const waitlistRoutes = router;
