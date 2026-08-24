import { Router } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { ConsumerFeaturesController } from '../controllers/consumer-features.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/events/:eventId/reviews', ConsumerFeaturesController.getReviews);
router.post('/events/:eventId/reviews', authenticate, ConsumerFeaturesController.createReview);

router.post('/promo/validate', ConsumerFeaturesController.validatePromo);
router.get('/promo', authenticate, requireRole(UserRole.ORGANISER, UserRole.ADMIN), ConsumerFeaturesController.listPromoCodes);
router.post('/promo', authenticate, requireRole(UserRole.ORGANISER, UserRole.ADMIN), ConsumerFeaturesController.createPromoCode);

router.get('/wishlist/my-items', authenticate, ConsumerFeaturesController.getMyWishlist);
router.post('/wishlist/:eventId/toggle', authenticate, ConsumerFeaturesController.toggleWishlist);

router.get('/referrals/my-info', authenticate, ConsumerFeaturesController.getReferralInfo);
router.post('/referrals/apply-code', authenticate, ConsumerFeaturesController.applyReferralCode);

router.get('/shows-availability', ConsumerFeaturesController.getShowsAvailability);

export const consumerFeaturesRoutes = router;
