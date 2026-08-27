import { z } from 'zod';
import { SeatCategory } from '@ticket-booking/shared';

const seatCategoryEnum = z.enum([
  SeatCategory.PREMIUM,
  SeatCategory.STANDARD,
  SeatCategory.ECONOMY
]);

export const createVenueSchema = z.object({
  name: z.string().min(2, 'Venue name must be at least 2 characters'),
  address: z.string().min(3, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  totalRows: z.coerce.number().int().positive().default(20),
  totalCols: z.coerce.number().int().positive().default(30)
});

export const seatSchema = z.object({
  rowLabel: z.string().min(1),
  seatNumber: z.number().int().positive(),
  gridRow: z.number().int().positive(),
  gridCol: z.number().int().positive(),
  coordX: z.number(),
  coordY: z.number(),
  category: seatCategoryEnum.default(SeatCategory.STANDARD),
  isAccessible: z.boolean().default(false)
});

export const createSeatLayoutSchema = z.object({
  name: z.string().min(2, 'Layout name must be at least 2 characters'),
  seats: z.array(seatSchema).min(1, 'Layout must contain at least one seat')
});

export const duplicateLayoutSchema = z.object({
  name: z.string().min(2, 'Cloned layout name must be at least 2 characters'),
  targetVenueId: z.string().uuid().optional()
});
