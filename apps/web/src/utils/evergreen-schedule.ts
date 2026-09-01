import { ShowDto, EventType, SeatCategory } from '@ticket-booking/shared';

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

/**
 * Normalizes a date to a prime evening showtime for realistic event schedules
 */
export function getPrimeShowtime(baseDateMs: number, eventType: EventType | string, slotIndex = 0): Date {
  const d = new Date(baseDateMs);
  
  // Set standard prime hours based on event category and slot index
  let hour = 19;
  let minute = 30;

  switch (eventType) {
    case EventType.MOVIE:
      hour = slotIndex % 3 === 0 ? 16 : slotIndex % 3 === 1 ? 19 : 21;
      minute = slotIndex % 2 === 0 ? 0 : 30;
      break;
    case EventType.CONCERT:
      hour = slotIndex % 2 === 0 ? 20 : 18;
      minute = 0;
      break;
    case EventType.THEATRE:
      hour = slotIndex % 2 === 0 ? 19 : 15;
      minute = 30;
      break;
    case EventType.SPORTS:
      hour = slotIndex % 2 === 0 ? 16 : 19;
      minute = 30;
      break;
  }

  d.setHours(hour, minute, 0, 0);
  return d;
}

/**
 * Evergreen Schedule Transformer:
 * Ensures that all upcoming events automatically roll forward as calendar dates change,
 * guaranteeing shows exist for Today, Tomorrow, and upcoming dates with full pricing.
 */
export function ensureEvergreenShows(shows: ShowDto[]): ShowDto[] {
  const now = Date.now();

  return shows.map((show, idx) => {
    const originalStartTime = new Date(show.startTime).getTime();
    const durationMs = (show.event?.durationMin || 150) * 60 * 1000;

    // Default category pricings guarantee
    let categoryPricings = show.categoryPricings;
    if (!categoryPricings || categoryPricings.length === 0) {
      let prem = 450;
      let std = 280;
      let eco = 180;
      if (show.event?.type === EventType.CONCERT) { prem = 1999; std = 1199; eco = 699; }
      else if (show.event?.type === EventType.THEATRE) { prem = 1750; std = 950; eco = 550; }
      else if (show.event?.type === EventType.SPORTS) { prem = 1250; std = 750; eco = 350; }

      categoryPricings = [
        { id: `pr-${show.id}-prem`, showId: show.id, category: SeatCategory.PREMIUM, price: prem },
        { id: `pr-${show.id}-std`, showId: show.id, category: SeatCategory.STANDARD, price: std },
        { id: `pr-${show.id}-eco`, showId: show.id, category: SeatCategory.ECONOMY, price: eco }
      ];
    } else {
      categoryPricings = categoryPricings.map((cp) => ({
        ...cp,
        category: (cp.category as string).toUpperCase() as SeatCategory
      }));
    }

    // Check if this is a designated past event
    const isExplicitPast = show.id.includes('past') ||
      (show.event?.description?.includes('historic') ||
       show.event?.description?.includes('timeless') ||
       show.event?.description?.includes('anniversary') ||
       show.event?.title?.toLowerCase().includes('world cup') ||
       show.event?.title?.toLowerCase().includes('eras tour') ||
       show.event?.title?.toLowerCase().includes('oppenheimer') ||
       show.event?.title?.toLowerCase().includes('hamilton') ||
       show.event?.title?.toLowerCase().includes('interstellar'));

    if (isExplicitPast) {
      // Ensure past events remain in the past with realistic fixed offsets
      const pastOffsetDays = 15 + ((idx * 17) % 75);
      const pastStart = new Date(now - pastOffsetDays * ONE_DAY);
      pastStart.setHours(19, 30, 0, 0);
      const pastEnd = new Date(pastStart.getTime() + durationMs);

      return {
        ...show,
        categoryPricings,
        startTime: pastStart.toISOString(),
        endTime: pastEnd.toISOString()
      };
    }

    // For Live & Upcoming shows: if scheduled date has passed, roll forward to active calendar dates
    if (originalStartTime < now) {
      // Distribute shows smoothly across today (offset 0), tomorrow (+1), and upcoming 14 days
      const dayOffset = (idx % 10);
      const targetDateMs = now + dayOffset * ONE_DAY;
      const newStart = getPrimeShowtime(targetDateMs, show.event?.type || EventType.MOVIE, idx);

      // If scheduled time on today is already in the past, push it to tomorrow
      if (newStart.getTime() < now + 2 * ONE_HOUR) {
        newStart.setTime(newStart.getTime() + ONE_DAY);
      }

      const newEnd = new Date(newStart.getTime() + durationMs);

      return {
        ...show,
        categoryPricings,
        startTime: newStart.toISOString(),
        endTime: newEnd.toISOString()
      };
    }

    return {
      ...show,
      categoryPricings
    };
  });
}

