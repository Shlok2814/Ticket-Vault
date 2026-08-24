import { Router } from 'express';
import { healthRoutes } from './health.routes.js';
import { authRoutes } from './auth.routes.js';
import { organiserRoutes } from './organiser.routes.js';
import { adminRoutes } from './admin.routes.js';
import { venueRoutes } from './venue.routes.js';
import { eventRoutes } from './event.routes.js';
import { showRoutes } from './show.routes.js';
import { seatRoutes } from './seat.routes.js';
import { bookingRoutes } from './booking.routes.js';
import { waitlistRoutes } from './waitlist.routes.js';
import { consumerFeaturesRoutes } from './consumer-features.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/organisers', organiserRoutes);
router.use('/admin', adminRoutes);
router.use('/events', eventRoutes);
router.use('/shows', seatRoutes);
router.use('/shows', showRoutes);
router.use('/bookings', bookingRoutes);
router.use('/waitlist', waitlistRoutes);
router.use('/', consumerFeaturesRoutes);
router.use('/', venueRoutes);

export const apiRouter = router;
