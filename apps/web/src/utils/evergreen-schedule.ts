import { ShowDto, EventType } from '@ticket-booking/shared';

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

/**
 * Normalizes a date to a prime evening showtime for realistic event schedules
 */
export function getPrimeShowtime(baseDateMs: number, eventType: EventType | string, slotIndex = 0): Date {
  const d = new Date(baseDateMs);
  
  // Set standard prime hours based on event category
  let hour = 19;
  let minute = 30;

  switch (eventType) {
    case EventType.MOVIE:
      hour = slotIndex % 2 === 0 ? 19 : 21;
      minute = slotIndex % 2 === 0 ? 0 : 30;
      break;
    case EventType.CONCERT:
      hour = 20;
      minute = 0;
      break;
    case EventType.THEATRE:
      hour = 19;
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
 * Ensures that all upcoming events automatically roll forward if their scheduled date passes.
 * Permanent past events remain anchored in the past archive.
 */
export function ensureEvergreenShows(shows: ShowDto[]): ShowDto[] {
  const now = Date.now();

  return shows.map((show, idx) => {
    const originalStartTime = new Date(show.startTime).getTime();
    const durationMs = (show.event?.durationMin || 150) * 60 * 1000;

    // If this is a designated past event (id starts with 'past-' or has negative offset tag)
    const isExplicitPast = show.id.includes('past') || (show.event?.description?.includes('historic') || show.event?.description?.includes('timeless') || show.event?.description?.includes('anniversary'));

    if (isExplicitPast) {
      // Ensure past events remain in the past with realistic fixed offsets (e.g. 15 to 90 days ago)
      const pastOffsetDays = 15 + ((idx * 17) % 75);
      const pastStart = new Date(now - pastOffsetDays * ONE_DAY);
      pastStart.setHours(19, 30, 0, 0);
      const pastEnd = new Date(pastStart.getTime() + durationMs);

      return {
        ...show,
        startTime: pastStart.toISOString(),
        endTime: pastEnd.toISOString()
      };
    }

    // For Live & Upcoming shows: if the scheduled date has passed, roll it forward!
    if (originalStartTime < now) {
      // Calculate a fresh future rolling date (between tomorrow and 28 days ahead)
      const cycleDays = 28;
      const rollingOffsetDays = 1 + ((idx * 2.5 + Math.floor((now - originalStartTime) / ONE_DAY)) % cycleDays);
      const targetDateMs = now + rollingOffsetDays * ONE_DAY;
      const newStart = getPrimeShowtime(targetDateMs, show.event?.type || EventType.MOVIE, idx);
      
      // Ensure it is strictly in the future
      if (newStart.getTime() < now + 6 * ONE_HOUR) {
        newStart.setDate(newStart.getDate() + 1);
      }

      const newEnd = new Date(newStart.getTime() + durationMs);

      return {
        ...show,
        startTime: newStart.toISOString(),
        endTime: newEnd.toISOString()
      };
    }

    return show;
  });
}
