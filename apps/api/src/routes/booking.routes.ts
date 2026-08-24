import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller.js';
import { authenticate, optionalAuthenticate, requireRole } from '../middlewares/auth.middleware.js';
import { UserRole } from '@ticket-booking/shared';

const router = Router();

router.post('/checkout', authenticate, BookingController.checkout);
router.post('/:id/cancel', authenticate, BookingController.cancel);
router.post('/release-batch', optionalAuthenticate, BookingController.releaseBatch);
router.get('/my-bookings', authenticate, BookingController.listMyBookings);
router.post('/check-in', authenticate, requireRole(UserRole.ORGANISER, UserRole.ADMIN), BookingController.checkIn);

export const bookingRoutes = router;
