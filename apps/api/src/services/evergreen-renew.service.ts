import { SeatCategory, SeatState, EventType } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

const EXPLICIT_PAST_KEYWORDS = [
  'world cup',
  'misérables',
  'eras tour',
  'oppenheimer',
  'hamilton',
  'interstellar'
];

export class EvergreenRenewService {
  private static timer: NodeJS.Timeout | null = null;
  private static isRunning = false;

  /**
   * Starts the background renewal service that monitors calendar dates
   * and auto-renews expired showtimes and seat maps in real-time.
   */
  static start(intervalMs: number = 15 * 60 * 1000): void {
    if (this.timer) {
      clearInterval(this.timer);
    }

    // Run an initial renewal check on startup
    this.runRenewalCheck().catch((err) => {
      process.stderr.write(`[EvergreenRenew] Initial renewal error: ${err}\n`);
    });

    // Schedule periodic renewal check
    this.timer = setInterval(() => {
      this.runRenewalCheck().catch((err) => {
        process.stderr.write(`[EvergreenRenew] Periodic renewal error: ${err}\n`);
      });
    }, intervalMs);

    process.stdout.write(`[EvergreenRenew] Background renewal engine active (every ${intervalMs / 60000}m)\n`);
  }

  static stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Core renewal logic: updates database timestamps, repairs missing seats/pricing,
   * and purges stale Redis caches.
   */
  static async runRenewalCheck(): Promise<number> {
    if (this.isRunning) return 0;
    this.isRunning = true;

    try {
      const now = new Date();
      const nowMs = now.getTime();

      const shows = await prisma.show.findMany({
        where: { isCancelled: false },
        include: {
          event: true,
          venue: true,
          seatLayout: {
            include: {
              seats: true
            }
          },
          categoryPricings: true,
          showSeatStatuses: {
            take: 1
          }
        },
        orderBy: { startTime: 'asc' }
      });

      let renewedCount = 0;

      for (let idx = 0; idx < shows.length; idx++) {
        const show = shows[idx];
        const isExplicitPast = EXPLICIT_PAST_KEYWORDS.some((kw) =>
          show.event.title.toLowerCase().includes(kw)
        );

        // 1. Check if show has passed its schedule date
        const isExpired = show.startTime.getTime() < nowMs;
        const durationMin = show.event.durationMin || 150;
        const durationMs = durationMin * 60 * 1000;

        if (isExplicitPast) {
          // Keep archived historic events anchored in the past (15 to 90 days ago)
          const pastDays = 15 + ((idx * 17) % 75);
          const pastStart = new Date(nowMs - pastDays * ONE_DAY_MS);
          pastStart.setHours(19, 30, 0, 0);
          const pastEnd = new Date(pastStart.getTime() + durationMs);

          if (Math.abs(show.startTime.getTime() - pastStart.getTime()) > 7 * ONE_DAY_MS) {
            await prisma.show.update({
              where: { id: show.id },
              data: {
                startTime: pastStart,
                endTime: pastEnd
              }
            });
            renewedCount++;
          }
        } else if (isExpired) {
          // Auto-roll active live shows into fresh prime upcoming dates (1 to 28 days ahead)
          const offsetDays = 1 + ((idx * 2.5 + Math.floor((nowMs - show.startTime.getTime()) / ONE_DAY_MS)) % 28);
          const newStart = new Date(nowMs + offsetDays * ONE_DAY_MS);

          // Set prime hours based on event type
          let primeHour = 19;
          let primeMinute = 30;

          if (show.event.type === EventType.MOVIE) {
            primeHour = idx % 3 === 0 ? 16 : idx % 3 === 1 ? 19 : 22;
            primeMinute = idx % 2 === 0 ? 0 : 30;
          } else if (show.event.type === EventType.CONCERT) {
            primeHour = 20;
            primeMinute = 0;
          } else if (show.event.type === EventType.SPORTS) {
            primeHour = idx % 2 === 0 ? 16 : 19;
            primeMinute = 30;
          }

          newStart.setHours(primeHour, primeMinute, 0, 0);

          // If calculated time is too close or in the past, push to next day
          if (newStart.getTime() < nowMs + 4 * ONE_HOUR_MS) {
            newStart.setDate(newStart.getDate() + 1);
          }

          const newEnd = new Date(newStart.getTime() + durationMs);

          await prisma.show.update({
            where: { id: show.id },
            data: {
              startTime: newStart,
              endTime: newEnd
            }
          });
          renewedCount++;
        }

        // 2. Ensure Category Pricings exist
        if (!show.categoryPricings || show.categoryPricings.length === 0) {
          let premPrice = 450;
          let stdPrice = 280;
          let ecoPrice = 180;

          if (show.event.type === EventType.CONCERT) {
            premPrice = 1999;
            stdPrice = 1199;
            ecoPrice = 699;
          } else if (show.event.type === EventType.THEATRE) {
            premPrice = 1750;
            stdPrice = 950;
            ecoPrice = 550;
          } else if (show.event.type === EventType.SPORTS) {
            premPrice = 1250;
            stdPrice = 750;
            ecoPrice = 350;
          }

          await prisma.showCategoryPricing.createMany({
            data: [
              { showId: show.id, category: SeatCategory.PREMIUM, price: premPrice },
              { showId: show.id, category: SeatCategory.STANDARD, price: stdPrice },
              { showId: show.id, category: SeatCategory.ECONOMY, price: ecoPrice }
            ],
            skipDuplicates: true
          });
        }

        // 3. Ensure Show Seat Statuses exist
        const seatStatusesCount = await prisma.showSeatStatus.count({
          where: { showId: show.id }
        });

        if (seatStatusesCount === 0 && show.seatLayout?.seats?.length) {
          const bookedThreshold = (idx % 3 === 0) ? 0.35 : (idx % 3 === 1) ? 0.65 : 0.15;
          const statusData = show.seatLayout.seats.map((seat, sIdx) => {
            const isBooked = sIdx < Math.floor(show.seatLayout.seats.length * bookedThreshold);
            return {
              showId: show.id,
              seatId: seat.id,
              status: isBooked ? SeatState.BOOKED : SeatState.AVAILABLE
            };
          });

          await prisma.showSeatStatus.createMany({
            data: statusData,
            skipDuplicates: true
          });
        }
      }

      // 4. Ensure every active live event has scheduled showtimes across the upcoming 14 days
      const activeEvents = await prisma.event.findMany({
        where: {
          NOT: {
            OR: EXPLICIT_PAST_KEYWORDS.map((kw) => ({
              title: { contains: kw, mode: 'insensitive' }
            }))
          }
        },
        include: {
          shows: {
            where: { isCancelled: false }
          }
        }
      });

      const defaultVenue = await prisma.venue.findFirst({
        include: { seatLayouts: { include: { seats: true } } }
      });

      if (defaultVenue && defaultVenue.seatLayouts.length > 0) {
        const layout = defaultVenue.seatLayouts[0];
        const times = [
          { hour: 16, min: 0 },
          { hour: 19, min: 30 },
          { hour: 22, min: 0 }
        ];

        for (const ev of activeEvents) {
          const templateShow = ev.shows[0];
          const venueId = templateShow?.venueId || defaultVenue.id;
          const seatLayoutId = templateShow?.seatLayoutId || layout.id;
          const holdTtlMinutes = templateShow?.holdTtlMinutes || 10;
          const maxSeatsPerUser = templateShow?.maxSeatsPerUser || 8;

          for (let dayOffset = 0; dayOffset < 10; dayOffset++) {
            const targetDate = new Date(nowMs + dayOffset * ONE_DAY_MS);
            const dateStr = targetDate.toISOString().split('T')[0];

            for (const t of times) {
              const start = new Date(targetDate);
              start.setHours(t.hour, t.min, 0, 0);

              if (start.getTime() > nowMs) {
                const durationMin = ev.durationMin || 150;
                const end = new Date(start.getTime() + durationMin * 60 * 1000);
                const synthesizedId = `${templateShow?.id || `show-${ev.id}`}-${dateStr}-${t.hour}${t.min}`;

                const existingSlot = await prisma.show.findUnique({
                  where: { id: synthesizedId }
                });

                if (!existingSlot) {
                  try {
                    await prisma.show.create({
                      data: {
                        id: synthesizedId,
                        eventId: ev.id,
                        venueId,
                        seatLayoutId,
                        startTime: start,
                        endTime: end,
                        holdTtlMinutes,
                        maxSeatsPerUser,
                        isCancelled: false
                      }
                    });

                    let prem = 450;
                    let std = 280;
                    let eco = 180;
                    if (ev.type === EventType.CONCERT) { prem = 1999; std = 1199; eco = 699; }
                    else if (ev.type === EventType.THEATRE) { prem = 1750; std = 950; eco = 550; }
                    else if (ev.type === EventType.SPORTS) { prem = 1250; std = 750; eco = 350; }

                    await prisma.showCategoryPricing.createMany({
                      data: [
                        { showId: synthesizedId, category: SeatCategory.PREMIUM, price: prem },
                        { showId: synthesizedId, category: SeatCategory.STANDARD, price: std },
                        { showId: synthesizedId, category: SeatCategory.ECONOMY, price: eco }
                      ],
                      skipDuplicates: true
                    });

                    if (layout.seats.length > 0) {
                      await prisma.showSeatStatus.createMany({
                        data: layout.seats.map((seat, sIdx) => ({
                          showId: synthesizedId,
                          seatId: seat.id,
                          status: ((sIdx + dayOffset) % 4 === 0) ? SeatState.BOOKED : SeatState.AVAILABLE
                        })),
                        skipDuplicates: true
                      });
                    }

                    renewedCount++;
                  } catch {}
                }
              }
            }
          }
        }
      }

      // If any shows were renewed or repaired, flush Redis caches
      if (renewedCount > 0) {
        await this.flushStaleCaches();
        process.stdout.write(`[EvergreenRenew] Successfully rolled & renewed ${renewedCount} showtimes to current calendar\n`);
      }

      return renewedCount;
    } catch (err) {
      process.stderr.write(`[EvergreenRenew] Error during renewal check: ${err}\n`);
      return 0;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Immediately guarantees a single show is rolled forward and active.
   */
  static async ensureShowIsActive(showId: string): Promise<void> {
    try {
      const show = await prisma.show.findUnique({
        where: { id: showId },
        include: {
          event: true,
          seatLayout: {
            include: { seats: true }
          },
          categoryPricings: true
        }
      });

      if (!show) return;

      const now = new Date();
      const nowMs = now.getTime();
      const isExplicitPast = EXPLICIT_PAST_KEYWORDS.some((kw) =>
        show.event.title.toLowerCase().includes(kw)
      );

      if (!isExplicitPast && show.startTime.getTime() < nowMs) {
        const newStart = new Date(nowMs + 2 * ONE_DAY_MS);
        newStart.setHours(19, 30, 0, 0);
        const durationMs = (show.event.durationMin || 150) * 60 * 1000;
        const newEnd = new Date(newStart.getTime() + durationMs);

        await prisma.show.update({
          where: { id: showId },
          data: {
            startTime: newStart,
            endTime: newEnd
          }
        });
      }

      // Ensure seat statuses exist
      const seatCount = await prisma.showSeatStatus.count({ where: { showId } });
      if (seatCount === 0 && show.seatLayout?.seats?.length) {
        const statusData = show.seatLayout.seats.map((seat, sIdx) => ({
          showId: show.id,
          seatId: seat.id,
          status: sIdx < 30 ? SeatState.BOOKED : SeatState.AVAILABLE
        }));
        await prisma.showSeatStatus.createMany({
          data: statusData,
          skipDuplicates: true
        });
      }

      // Invalidate Redis caches for this show
      try {
        const keys = await defaultRedis.keys(`*${showId}*`);
        if (keys.length > 0) {
          await defaultRedis.del(...keys);
        }
      } catch {}
    } catch (err) {
      process.stderr.write(`[EvergreenRenew] Error in ensureShowIsActive for ${showId}: ${err}\n`);
    }
  }

  /**
   * Flushes all Redis caches associated with shows, seatmaps, and availability.
   */
  static async flushStaleCaches(): Promise<void> {
    try {
      const showKeys = await defaultRedis.keys('shows:*');
      const seatmapKeys = await defaultRedis.keys('seatmap:*');
      const showDetailsKeys = await defaultRedis.keys('show:details:*');
      const allKeys = [...showKeys, ...seatmapKeys, ...showDetailsKeys];

      if (allKeys.length > 0) {
        await defaultRedis.del(...allKeys);
      }
    } catch {}
  }
}
