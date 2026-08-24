import {
  ReviewDto,
  CreateReviewInput,
  PromoCodeDto,
  CreatePromoCodeInput,
  ValidatePromoInput,
  ValidatePromoResult,
  WishlistItemDto,
  ReferralInfoDto,
  ShowAvailabilityDto,
  DiscountType,
  SeatState
} from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';
import { AppError } from '../middlewares/error.middleware.js';

export class ConsumerFeaturesService {
  static async getReviewsByEvent(eventId: string): Promise<ReviewDto[]> {
    const reviews = await prisma.review.findMany({
      where: { eventId },
      include: { user: true },
      orderBy: { createdAt: 'desc' }
    });

    return reviews.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.user.name,
      eventId: r.eventId,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString()
    }));
  }

  static async createReview(userId: string, input: CreateReviewInput): Promise<ReviewDto> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (input.rating < 1 || input.rating > 5) {
      throw new AppError('Rating must be between 1 and 5 stars', 400, 'INVALID_RATING');
    }

    const review = await prisma.review.create({
      data: {
        userId,
        eventId: input.eventId,
        rating: Math.round(input.rating),
        comment: input.comment.trim()
      },
      include: { user: true }
    });

    return {
      id: review.id,
      userId: review.userId,
      userName: review.user.name,
      eventId: review.eventId,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString()
    };
  }

  static async validatePromoCode(input: ValidatePromoInput): Promise<ValidatePromoResult> {
    const code = input.code.trim().toUpperCase();
    const promo = await prisma.promoCode.findUnique({
      where: { code }
    });

    if (!promo || !promo.isActive) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: input.orderAmount,
        code,
        discountType: DiscountType.FLAT,
        discountValue: 0,
        message: 'Invalid promo code. Please check and try again.'
      };
    }

    if (new Date() > promo.expiresAt) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: input.orderAmount,
        code,
        discountType: promo.discountType as DiscountType,
        discountValue: promo.discountValue,
        message: 'This promo code has expired.'
      };
    }

    if (promo.usageCount >= promo.usageLimit) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: input.orderAmount,
        code,
        discountType: promo.discountType as DiscountType,
        discountValue: promo.discountValue,
        message: 'Maximum usage limit reached for this promo code.'
      };
    }

    if (input.orderAmount < promo.minOrderValue) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: input.orderAmount,
        code,
        discountType: promo.discountType as DiscountType,
        discountValue: promo.discountValue,
        message: `Minimum order amount of ₹${promo.minOrderValue.toFixed(2)} required for this coupon.`
      };
    }

    let discount = 0;
    if (promo.discountType === DiscountType.PERCENTAGE) {
      discount = (input.orderAmount * promo.discountValue) / 100;
      if (promo.maxDiscount && discount > promo.maxDiscount) {
        discount = promo.maxDiscount;
      }
    } else {
      discount = promo.discountValue;
    }

    discount = Math.min(discount, input.orderAmount);
    const finalAmount = Math.max(0, input.orderAmount - discount);

    return {
      valid: true,
      discountAmount: discount,
      finalAmount,
      code,
      discountType: promo.discountType as DiscountType,
      discountValue: promo.discountValue,
      message: `Coupon ${code} applied successfully!`
    };
  }

  static async listPromoCodes(): Promise<PromoCodeDto[]> {
    const codes = await prisma.promoCode.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return codes.map((c) => ({
      id: c.id,
      code: c.code,
      discountType: c.discountType as DiscountType,
      discountValue: c.discountValue,
      minOrderValue: c.minOrderValue,
      maxDiscount: c.maxDiscount,
      usageLimit: c.usageLimit,
      usageCount: c.usageCount,
      expiresAt: c.expiresAt.toISOString(),
      isActive: c.isActive,
      createdAt: c.createdAt.toISOString()
    }));
  }

  static async createPromoCode(input: CreatePromoCodeInput): Promise<PromoCodeDto> {
    const code = input.code.trim().toUpperCase();
    const existing = await prisma.promoCode.findUnique({ where: { code } });
    if (existing) {
      throw new AppError('Promo code already exists', 409, 'PROMO_ALREADY_EXISTS');
    }

    const created = await prisma.promoCode.create({
      data: {
        code,
        discountType: input.discountType,
        discountValue: input.discountValue,
        minOrderValue: input.minOrderValue ?? 0,
        maxDiscount: input.maxDiscount,
        usageLimit: input.usageLimit ?? 100,
        expiresAt: new Date(input.expiresAt),
        isActive: true
      }
    });

    return {
      id: created.id,
      code: created.code,
      discountType: created.discountType as DiscountType,
      discountValue: created.discountValue,
      minOrderValue: created.minOrderValue,
      maxDiscount: created.maxDiscount,
      usageLimit: created.usageLimit,
      usageCount: created.usageCount,
      expiresAt: created.expiresAt.toISOString(),
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString()
    };
  }

  static async toggleWishlist(userId: string, eventId: string): Promise<{ wishlisted: boolean }> {
    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_eventId: { userId, eventId }
      }
    });

    if (existing) {
      await prisma.wishlist.delete({
        where: { id: existing.id }
      });
      return { wishlisted: false };
    }

    await prisma.wishlist.create({
      data: { userId, eventId }
    });
    return { wishlisted: true };
  }

  static async getMyWishlist(userId: string): Promise<WishlistItemDto[]> {
    const items = await prisma.wishlist.findMany({
      where: { userId },
      include: {
        event: {
          include: {
            shows: {
              include: {
                showSeatStatuses: true,
                categoryPricings: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return items.map((w) => {
      let isAlmostSoldOut = false;
      let minPrice: number | undefined;

      w.event.shows.forEach((show) => {
        const total = show.showSeatStatuses.length;
        const available = show.showSeatStatuses.filter((s) => s.status === SeatState.AVAILABLE).length;
        if (total > 0 && available > 0 && available <= total * 0.2) {
          isAlmostSoldOut = true;
        }

        show.categoryPricings.forEach((cp) => {
          if (minPrice === undefined || cp.price < minPrice) {
            minPrice = cp.price;
          }
        });
      });

      return {
        id: w.id,
        userId: w.userId,
        eventId: w.eventId,
        createdAt: w.createdAt.toISOString(),
        isAlmostSoldOut,
        minPrice,
        event: {
          id: w.event.id,
          organiserId: w.event.organiserId,
          title: w.event.title,
          description: w.event.description,
          type: w.event.type,
          durationMin: w.event.durationMin,
          posterUrl: w.event.posterUrl,
          createdAt: w.event.createdAt.toISOString(),
          updatedAt: w.event.updatedAt.toISOString()
        }
      };
    });
  }

  static async getReferralInfo(userId: string): Promise<ReferralInfoDto> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const code = user.referralCode || `VAULT${user.id.slice(0, 4).toUpperCase()}`;
    if (!user.referralCode) {
      await prisma.user.update({
        where: { id: userId },
        data: { referralCode: code }
      });
    }

    const totalReferred = await prisma.user.count({
      where: { referredByCode: code }
    });

    return {
      referralCode: code,
      walletBalance: user.walletBalance,
      totalReferred
    };
  }

  static async applyReferralCode(userId: string, referralCode: string): Promise<{ success: boolean; bonus: number; balance: number }> {
    const code = referralCode.trim().toUpperCase();
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (user.referredByCode) {
      throw new AppError('You have already applied a referral code', 400, 'ALREADY_REFERRED');
    }

    if (user.referralCode === code) {
      throw new AppError('You cannot use your own referral code', 400, 'SELF_REFERRAL_NOT_ALLOWED');
    }

    const referrer = await prisma.user.findUnique({
      where: { referralCode: code }
    });

    if (!referrer) {
      throw new AppError('Referral code not found', 404, 'INVALID_REFERRAL_CODE');
    }

    const bonus = 100.0;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          referredByCode: code,
          walletBalance: { increment: bonus }
        }
      }),
      prisma.user.update({
        where: { id: referrer.id },
        data: {
          walletBalance: { increment: bonus }
        }
      })
    ]);

    const updatedUser = await prisma.user.findUnique({ where: { id: userId } });

    return {
      success: true,
      bonus,
      balance: updatedUser?.walletBalance ?? bonus
    };
  }

  static async getShowsAvailability(): Promise<Record<string, ShowAvailabilityDto>> {
    const cacheKey = 'shows:availability:cache';
    try {
      const cached = await defaultRedis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {}

    const shows = await prisma.show.findMany({
      where: { isCancelled: false },
      select: {
        id: true,
        showSeatStatuses: {
          select: { status: true }
        }
      }
    });

    const result: Record<string, ShowAvailabilityDto> = {};

    for (const show of shows) {
      const total = show.showSeatStatuses.length;
      let available = 0;
      let held = 0;
      let booked = 0;

      for (let i = 0; i < total; i++) {
        const st = show.showSeatStatuses[i].status;
        if (st === SeatState.AVAILABLE) available++;
        else if (st === SeatState.HELD) held++;
        else if (st === SeatState.BOOKED) booked++;
      }

      const pct = total > 0 ? (available / total) * 100 : 0;

      let badge: ShowAvailabilityDto['badge'] = 'AVAILABLE';
      let badgeText = '';

      if (available === 0) {
        badge = 'SOLD_OUT';
        badgeText = 'Sold Out';
      } else if (pct <= 15) {
        badge = 'ALMOST_SOLD_OUT';
        badgeText = `⚡ Only ${available} left!`;
      } else if (pct <= 35) {
        badge = 'FILLING_FAST';
        badgeText = `🔥 Filling Fast`;
      }

      result[show.id] = {
        showId: show.id,
        totalSeats: total,
        availableSeats: available,
        heldSeats: held,
        bookedSeats: booked,
        percentAvailable: pct,
        badge,
        badgeText
      };
    }

    try {
      await defaultRedis.set(cacheKey, JSON.stringify(result), 'EX', 3600);
    } catch {}

    return result;
  }
}
