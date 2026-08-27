import { z } from 'zod';
import { EventType, SeatCategory } from '@ticket-booking/shared';

const eventTypeEnum = z.enum([
  EventType.MOVIE,
  EventType.CONCERT,
  EventType.THEATRE,
  EventType.SPORTS
]);
const seatCategoryEnum = z.enum([
  SeatCategory.PREMIUM,
  SeatCategory.STANDARD,
  SeatCategory.ECONOMY
]);

export const createEventSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  type: eventTypeEnum,
  durationMin: z.coerce.number().int().positive(),
  posterUrl: z.string().url().optional().or(z.literal(''))
});

export const pricingItemSchema = z.object({
  category: seatCategoryEnum,
  price: z.coerce.number().positive('Price must be greater than 0')
});

export const createShowSchema = z.object({
  eventId: z.string().uuid(),
  venueId: z.string().uuid(),
  seatLayoutId: z.string().uuid(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime().optional(),
  holdTtlMinutes: z.coerce.number().int().min(1).max(60).default(10),
  pricings: z.array(pricingItemSchema).min(1, 'At least one category pricing is required')
});

export const updateShowSchema = z.object({
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  holdTtlMinutes: z.coerce.number().int().min(1).max(60).optional(),
  pricings: z.array(pricingItemSchema).optional()
});
