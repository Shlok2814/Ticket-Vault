import { Router } from 'express';
import { SeatController } from '../controllers/seat.controller.js';
import { authenticate, optionalAuthenticate } from '../middlewares/auth.middleware.js';
import { botMitigationHoldGuard } from '../middlewares/bot-mitigation.middleware.js';

const router = Router();

router.get('/:showId/seatmap', optionalAuthenticate, SeatController.getSeatMap);
router.post('/:showId/seats/:seatId/hold', authenticate, botMitigationHoldGuard, SeatController.holdSeat);
router.post('/:showId/seats/hold-batch', authenticate, botMitigationHoldGuard, SeatController.holdBatch);
router.post('/:showId/seats/:seatId/release', authenticate, SeatController.releaseSeat);

export const seatRoutes = router;
