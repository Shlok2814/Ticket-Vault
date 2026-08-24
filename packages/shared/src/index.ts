export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: ApiErrorDetail[] | unknown;
}

export interface ApiResponseSuccess<T> {
  success: true;
  data: T;
  error: null;
}

export interface ApiResponseError {
  success: false;
  data: null;
  error: ApiError;
}

export type ApiResponse<T> = ApiResponseSuccess<T> | ApiResponseError;

export interface HealthCheckData {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
  };
}

export const UserRole = {
  CUSTOMER: 'CUSTOMER',
  ORGANISER: 'ORGANISER',
  ADMIN: 'ADMIN'
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const EventType = {
  MOVIE: 'MOVIE',
  CONCERT: 'CONCERT',
  THEATRE: 'THEATRE',
  SPORTS: 'SPORTS'
} as const;
export type EventType = (typeof EventType)[keyof typeof EventType];

export const SeatCategory = {
  PREMIUM: 'PREMIUM',
  STANDARD: 'STANDARD',
  ECONOMY: 'ECONOMY'
} as const;
export type SeatCategory = (typeof SeatCategory)[keyof typeof SeatCategory];

export const SeatState = {
  AVAILABLE: 'AVAILABLE',
  HELD: 'HELD',
  BOOKED: 'BOOKED'
} as const;
export type SeatState = (typeof SeatState)[keyof typeof SeatState];

export const CustomerSeatStatus = {
  AVAILABLE: 'AVAILABLE',
  HELD_BY_YOU: 'HELD_BY_YOU',
  HELD_BY_OTHER: 'HELD_BY_OTHER',
  BOOKED: 'BOOKED'
} as const;
export type CustomerSeatStatus = (typeof CustomerSeatStatus)[keyof typeof CustomerSeatStatus];

export const BookingStatus = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED'
} as const;
export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export const PaymentStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED'
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const WaitlistStatus = {
  ACTIVE: 'ACTIVE',
  OFFERED: 'OFFERED',
  EXPIRED: 'EXPIRED',
  FULFILLED: 'FULFILLED',
  CANCELLED: 'CANCELLED'
} as const;
export type WaitlistStatus = (typeof WaitlistStatus)[keyof typeof WaitlistStatus];

export const OfferStatus = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED'
} as const;
export type OfferStatus = (typeof OfferStatus)[keyof typeof OfferStatus];

export const ApplicationStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED'
} as const;
export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponseData {
  user: UserDto;
  tokens: AuthTokens;
}

export interface OrganiserApplicationDto {
  id: string;
  userId: string;
  organizationName: string;
  contactEmail: string;
  description: string;
  status: ApplicationStatus;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SeatData {
  id?: string;
  rowLabel: string;
  seatNumber: number;
  gridRow: number;
  gridCol: number;
  coordX: number;
  coordY: number;
  category: SeatCategory;
  isAccessible: boolean;
}

export interface SeatLayoutDto {
  id: string;
  venueId: string;
  name: string;
  totalCapacity: number;
  seats?: SeatData[];
  createdAt: string;
  updatedAt: string;
}

export interface VenueDto {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  totalRows: number;
  totalCols: number;
  seatLayouts?: SeatLayoutDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateVenueInput {
  name: string;
  address: string;
  city: string;
  latitude?: number;
  longitude?: number;
  totalRows: number;
  totalCols: number;
}

export const CITY_CENTROIDS: Record<string, { lat: number; lng: number; label: string }> = {
  'Mumbai': { lat: 19.0760, lng: 72.8777, label: 'Mumbai' },
  'Delhi NCR': { lat: 28.6139, lng: 77.2090, label: 'Delhi NCR' },
  'Bengaluru': { lat: 12.9716, lng: 77.5946, label: 'Bengaluru' },
  'Hyderabad': { lat: 17.3850, lng: 78.4867, label: 'Hyderabad' },
  'Pune': { lat: 18.5204, lng: 73.8567, label: 'Pune' },
  'Chennai': { lat: 13.0827, lng: 80.2707, label: 'Chennai' },
  'Kolkata': { lat: 22.5726, lng: 88.3639, label: 'Kolkata' },
  'Ahmedabad': { lat: 23.0225, lng: 72.5714, label: 'Ahmedabad' }
};

export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export interface CreateSeatLayoutInput {
  name: string;
  seats: SeatData[];
}

export interface DuplicateLayoutInput {
  name: string;
  targetVenueId?: string;
}

export interface EventDto {
  id: string;
  organiserId: string;
  title: string;
  description: string;
  type: EventType;
  durationMin: number;
  posterUrl?: string | null;
  showsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventInput {
  title: string;
  description: string;
  type: EventType;
  durationMin: number;
  posterUrl?: string;
}

export interface ShowCategoryPricingDto {
  id: string;
  showId: string;
  category: SeatCategory;
  price: number;
}

export interface ShowDto {
  id: string;
  eventId: string;
  venueId: string;
  seatLayoutId: string;
  startTime: string;
  endTime: string;
  holdTtlMinutes: number;
  maxSeatsPerUser: number;
  isCancelled: boolean;
  event?: EventDto;
  venue?: VenueDto;
  seatLayout?: SeatLayoutDto;
  categoryPricings?: ShowCategoryPricingDto[];
  createdAt: string;
  updatedAt: string;
}

export interface ShowCategoryPricingInput {
  category: SeatCategory;
  price: number;
}

export interface CreateShowInput {
  eventId: string;
  venueId: string;
  seatLayoutId: string;
  startTime: string;
  endTime?: string;
  holdTtlMinutes?: number;
  maxSeatsPerUser?: number;
  pricings: ShowCategoryPricingInput[];
}

export interface UpdateShowInput {
  startTime?: string;
  endTime?: string;
  holdTtlMinutes?: number;
  maxSeatsPerUser?: number;
  pricings?: ShowCategoryPricingInput[];
}

export type PricingSignal = 'UNDERPRICED' | 'OVERPRICED' | 'OPTIMAL';

export interface PricingAdvisory {
  category: SeatCategory;
  signal: PricingSignal;
  currentPrice: number;
  occupancyRate: number;
  message: string;
  suggestedAction: string;
}

export interface CategoryAnalytics {
  category: SeatCategory;
  price: number;
  totalSeats: number;
  bookedSeats: number;
  heldSeats: number;
  availableSeats: number;
  occupancyPercent: number;
  revenue: number;
  advisory: PricingAdvisory;
}

export interface WaitlistCategoryDepth {
  category: SeatCategory;
  waitingCount: number;
  totalRequestedSeats: number;
}

export interface WaitlistDepthDto {
  showId: string;
  totalWaitingCount: number;
  categories: WaitlistCategoryDepth[];
}

export interface ShowAnalyticsDto {
  showId: string;
  eventTitle: string;
  venueName: string;
  startTime: string;
  totalCapacity: number;
  totalBooked: number;
  totalHeld: number;
  totalAvailable: number;
  overallOccupancyPercent: number;
  totalRevenue: number;
  categories: CategoryAnalytics[];
  waitlistDepth?: WaitlistDepthDto;
}

export interface ShowLiveSeatDto {
  id: string;
  rowLabel: string;
  seatNumber: number;
  gridRow: number;
  gridCol: number;
  coordX: number;
  coordY: number;
  category: SeatCategory;
  price: number;
  isAccessible: boolean;
  status: CustomerSeatStatus;
  heldExpiresAt?: string | null;
}

export interface ShowSeatMapDto {
  show: ShowDto;
  seats: ShowLiveSeatDto[];
  userHoldExpiresAt?: string | null;
  userHeldSeatIds: string[];
}

export interface SeatHoldResult {
  seatId: string;
  showId: string;
  status: CustomerSeatStatus;
  expiresAt: number;
}

export interface BatchHoldResult {
  showId: string;
  seatIds: string[];
  expiresAt: number;
  totalHeld: number;
}

export interface SeatHoldPayload {
  showId: string;
  seatId: string;
  userId: string;
  expiresAt: number;
}

export interface SeatReleasePayload {
  showId: string;
  seatId: string;
  userId?: string;
}

export interface SeatBookedPayload {
  showId: string;
  seatIds: string[];
  userId: string;
}

export interface WaitlistUpdatePayload {
  showId: string;
  category: SeatCategory;
  userId: string;
  position: number;
  totalWaiting: number;
}

export interface WaitlistOfferPayload {
  offerId: string;
  showId: string;
  category: SeatCategory;
  userId: string;
  offeredSeatIds: string[];
  expiresAt: number;
}

export interface ServerToClientEvents {
  'seat:held': (payload: SeatHoldPayload) => void;
  'seat:released': (payload: SeatReleasePayload) => void;
  'seat:booked': (payload: SeatBookedPayload) => void;
  'waitlist:updated': (payload: WaitlistUpdatePayload) => void;
  'waitlist:offered': (payload: WaitlistOfferPayload) => void;
}

export interface ClientToServerEvents {
  'show:join': (showId: string) => void;
  'show:leave': (showId: string) => void;
}

export interface BookingSeatDto {
  id: string;
  seatId: string;
  rowLabel: string;
  seatNumber: number;
  category: SeatCategory;
  price: number;
  isAccessible: boolean;
}

export interface BookingDto {
  id: string;
  userId: string;
  showId: string;
  status: BookingStatus;
  totalPrice: number;
  ticketToken: string;
  qrCodeDataUrl: string;
  checkedInAt: string | null;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  show: ShowDto;
  seats: BookingSeatDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutInput {
  showId: string;
  seatIds: string[];
  paymentMethod?: string;
}

export interface CheckInResultDto {
  valid: boolean;
  message: string;
  bookingId?: string;
  eventTitle?: string;
  venueName?: string;
  showTime?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  checkedInAt?: string;
  seats?: {
    rowLabel: string;
    seatNumber: number;
    category: SeatCategory;
  }[];
}

export interface JoinWaitlistInput {
  showId: string;
  category: SeatCategory;
  requestedSeatCount: number;
}

export interface WaitlistOfferDto {
  id: string;
  waitlistId: string;
  userId: string;
  showId: string;
  category: SeatCategory;
  offeredSeatIds: string[];
  offeredSeats?: ShowLiveSeatDto[];
  totalPrice?: number;
  expiresAt: string;
  status: OfferStatus;
  createdAt: string;
}

export interface WaitlistEntryDto {
  id: string;
  userId: string;
  showId: string;
  category: SeatCategory;
  requestedSeatCount: number;
  status: WaitlistStatus;
  queuePosition: number;
  totalInQueue: number;
  activeOffer?: WaitlistOfferDto | null;
  show?: ShowDto;
  createdAt: string;
}

export interface BestSeatRecommendation {
  seats: ShowLiveSeatDto[];
  isSplit: boolean;
  description: string;
  totalPrice: number;
  score: number;
  category: SeatCategory | 'MIXED';
}

export interface ReviewDto {
  id: string;
  userId: string;
  userName: string;
  eventId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface CreateReviewInput {
  eventId: string;
  rating: number;
  comment: string;
}

export const DiscountType = {
  PERCENTAGE: 'PERCENTAGE',
  FLAT: 'FLAT'
} as const;
export type DiscountType = (typeof DiscountType)[keyof typeof DiscountType];

export interface PromoCodeDto {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number | null;
  usageLimit: number;
  usageCount: number;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreatePromoCodeInput {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue?: number;
  maxDiscount?: number;
  usageLimit?: number;
  expiresAt: string;
}

export interface ValidatePromoInput {
  code: string;
  orderAmount: number;
}

export interface ValidatePromoResult {
  valid: boolean;
  discountAmount: number;
  finalAmount: number;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  message?: string;
}

export interface WishlistItemDto {
  id: string;
  userId: string;
  eventId: string;
  event: EventDto;
  createdAt: string;
  isAlmostSoldOut?: boolean;
  minPrice?: number;
}

export interface ReferralInfoDto {
  referralCode: string;
  walletBalance: number;
  totalReferred: number;
}

export interface ShowAvailabilityDto {
  showId: string;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  bookedSeats: number;
  percentAvailable: number;
  badge: 'AVAILABLE' | 'FILLING_FAST' | 'ALMOST_SOLD_OUT' | 'SOLD_OUT';
  badgeText: string;
}

export * from './seat-optimizer.js';
