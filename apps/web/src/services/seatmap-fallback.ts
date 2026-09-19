import {
  ShowSeatMapDto,
  ShowLiveSeatDto,
  CustomerSeatStatus,
  SeatCategory,
  BookingDto
} from '@ticket-booking/shared';
import { getResilientSeedShows } from './catalog-fallback';
import { ensureEvergreenShows } from '../utils/evergreen-schedule';

const LOCAL_HELD_SEATS_KEY = 'ticketvault_resilient_held_seats';
const LOCAL_BOOKINGS_KEY = 'ticketvault_resilient_bookings';

interface StoredSeatHold {
  showId: string;
  seatId: string;
  userId?: string;
  expiresAt: number;
}

function getStoredHeldSeats(): StoredSeatHold[] {
  try {
    const raw = sessionStorage.getItem(LOCAL_HELD_SEATS_KEY);
    if (!raw) return [];
    const now = Date.now();
    const list: StoredSeatHold[] = JSON.parse(raw);
    return list.filter((h) => h.expiresAt > now);
  } catch {
    return [];
  }
}

function saveStoredHeldSeats(holds: StoredSeatHold[]) {
  try {
    const now = Date.now();
    const valid = holds.filter((h) => h.expiresAt > now);
    sessionStorage.setItem(LOCAL_HELD_SEATS_KEY, JSON.stringify(valid));
  } catch {}
}

export function resilientHoldSeat(showId: string, seatId: string, userId?: string): { success: boolean; expiresAt: number } {
  const holds = getStoredHeldSeats();
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const nextHolds = holds.filter((h) => !(h.showId === showId && h.seatId === seatId));
  nextHolds.push({ showId, seatId, userId, expiresAt });
  saveStoredHeldSeats(nextHolds);
  return { success: true, expiresAt };
}

export function resilientReleaseSeat(showId: string, seatId: string): { success: boolean } {
  const holds = getStoredHeldSeats();
  const nextHolds = holds.filter((h) => !(h.showId === showId && h.seatId === seatId));
  saveStoredHeldSeats(nextHolds);
  return { success: true };
}

export function getResilientSeatMap(showId: string, _currentUserId?: string): ShowSeatMapDto {
  const allShows = ensureEvergreenShows(getResilientSeedShows());
  
  // Try exact match or base show prefix match
  let targetShow = allShows.find((s) => s.id === showId);
  
  let targetStartTime: string | undefined;
  let targetEndTime: string | undefined;

  const dateMatch = showId ? showId.match(/^(.*?)-(\d{4}-\d{2}-\d{2})-(\d{1,4})$/) : null;
  if (!targetShow && dateMatch) {
    const [, baseId, dateStr, timeDigits] = dateMatch;
    targetShow = allShows.find((s) => s.id === baseId || s.id.startsWith(baseId) || s.eventId === baseId || s.eventId.startsWith(baseId));

    if (targetShow) {
      const [year, month, day] = dateStr.split('-').map(Number);
      let hour = 19;
      let minute = 30;
      if (timeDigits.length === 3 || timeDigits.length === 4) {
        hour = parseInt(timeDigits.slice(0, 2), 10);
        minute = parseInt(timeDigits.slice(2), 10);
      } else if (timeDigits.length <= 2) {
        hour = parseInt(timeDigits, 10);
        minute = 0;
      }
      const slotStart = new Date(year, month - 1, day, hour, minute, 0, 0);
      const durationMin = targetShow.event?.durationMin || 150;
      const slotEnd = new Date(slotStart.getTime() + durationMin * 60 * 1000);
      targetStartTime = slotStart.toISOString();
      targetEndTime = slotEnd.toISOString();
    }
  }

  if (!targetShow) {
    targetShow = allShows.find((s) => showId && (showId.startsWith(s.id) || showId.includes(s.id)));
  }

  if (!targetShow && allShows.length > 0) {
    targetShow = allShows[0];
  }

  if (targetShow) {
    targetShow = {
      ...targetShow,
      id: showId,
      startTime: targetStartTime || targetShow.startTime,
      endTime: targetEndTime || targetShow.endTime,
      categoryPricings: (targetShow.categoryPricings && targetShow.categoryPricings.length > 0)
        ? targetShow.categoryPricings.map((p) => ({ ...p, showId }))
        : [
            { id: `pr-${showId}-prem`, showId, category: SeatCategory.PREMIUM, price: 450 },
            { id: `pr-${showId}-std`, showId, category: SeatCategory.STANDARD, price: 280 },
            { id: `pr-${showId}-eco`, showId, category: SeatCategory.ECONOMY, price: 180 }
          ]
    };
  } else {
    targetShow = {
      id: showId,
      eventId: `event-${showId}`,
      venueId: 'venue-grand-horizon-arena',
      seatLayoutId: 'layout-grand-horizon-arena',
      startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 150 * 60 * 1000).toISOString(),
      holdTtlMinutes: 10,
      maxSeatsPerUser: 8,
      isCancelled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: {
        id: `event-${showId}`,
        organiserId: 'org-system',
        title: 'Premiere Live Spectacle',
        description: 'Immersive cinematic entertainment experience with spatial 3D audio arrays and high dynamic range 4K laser projection.',
        type: 'MOVIE' as any,
        durationMin: 150,
        posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
        showsCount: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      venue: {
        id: 'venue-grand-horizon-arena',
        name: 'Grand Horizon Arena',
        address: 'Bandra Kurla Complex',
        city: 'Mumbai',
        latitude: 19.06,
        longitude: 72.8656,
        totalRows: 10,
        totalCols: 20,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      categoryPricings: [
        { id: `pr-${showId}-prem`, showId, category: SeatCategory.PREMIUM, price: 450 },
        { id: `pr-${showId}-std`, showId, category: SeatCategory.STANDARD, price: 280 },
        { id: `pr-${showId}-eco`, showId, category: SeatCategory.ECONOMY, price: 180 }
      ]
    };
  }

  const categoryPricings = targetShow.categoryPricings || [];
  const premPrice = categoryPricings.find((p) => String(p.category).toUpperCase() === 'PREMIUM')?.price ?? 450;
  const stdPrice = categoryPricings.find((p) => String(p.category).toUpperCase() === 'STANDARD')?.price ?? 280;
  const ecoPrice = categoryPricings.find((p) => String(p.category).toUpperCase() === 'ECONOMY')?.price ?? 180;

  const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const storedHolds = getStoredHeldSeats().filter((h) => h.showId === showId);
  const now = Date.now();

  let seedNum = 0;
  for (let i = 0; i < showId.length; i++) {
    seedNum = (seedNum * 31 + showId.charCodeAt(i)) % 100000;
  }

  const liveSeats: ShowLiveSeatDto[] = [];
  const userHeldSeatIds: string[] = [];
  let userHoldExpiresAt: string | null = null;

  for (let r = 0; r < rowLabels.length; r++) {
    const rowLabel = rowLabels[r];
    const gridRow = r + 1;

    let category: SeatCategory = SeatCategory.STANDARD;
    let price = stdPrice;

    if (r < 2) {
      category = SeatCategory.PREMIUM;
      price = premPrice;
    } else if (r >= 7) {
      category = SeatCategory.ECONOMY;
      price = ecoPrice;
    }

    for (let c = 1; c <= 20; c++) {
      const gridCol = c;
      const seatId = `seat-${showId}-${rowLabel}${c}`;
      const isAccessible = (r === 0 || r === 1 || r === 4 || r === 5 || r === 8 || r === 9) && (c === 1 || c === 2 || c === 19 || c === 20);

      let status: CustomerSeatStatus = CustomerSeatStatus.AVAILABLE;
      let heldExpiresAt: string | null = null;

      const userHold = storedHolds.find((h) => h.seatId === seatId);
      if (userHold && userHold.expiresAt > now) {
        status = CustomerSeatStatus.HELD_BY_YOU;
        userHeldSeatIds.push(seatId);
        heldExpiresAt = new Date(userHold.expiresAt).toISOString();
        if (!userHoldExpiresAt || heldExpiresAt > userHoldExpiresAt) {
          userHoldExpiresAt = heldExpiresAt;
        }
      } else {
        const pseudorandom = ((seedNum + (r + 1) * 37 + c * 17) % 100) / 100;
        const isCenterCluster = (c >= 6 && c <= 15) && (r >= 2 && r <= 6);
        const bookedThreshold = isCenterCluster ? 0.42 : 0.22;

        if (pseudorandom < bookedThreshold) {
          status = CustomerSeatStatus.BOOKED;
        } else if (pseudorandom < bookedThreshold + 0.05) {
          status = CustomerSeatStatus.HELD_BY_OTHER;
          heldExpiresAt = new Date(now + 4 * 60 * 1000).toISOString();
        }
      }

      liveSeats.push({
        id: seatId,
        rowLabel,
        seatNumber: c,
        gridRow,
        gridCol,
        coordX: (c - 1) * 36 + 20,
        coordY: r * 42 + 40,
        category,
        price,
        isAccessible,
        status,
        heldExpiresAt
      });
    }
  }

  return {
    show: targetShow,
    seats: liveSeats,
    userHoldExpiresAt,
    userHeldSeatIds
  };
}

export function saveResilientBooking(booking: BookingDto) {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
    const list: BookingDto[] = raw ? JSON.parse(raw) : [];
    const nextList = [booking, ...list.filter((b) => b.id !== booking.id)];
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(nextList));
  } catch {}
}

export function getResilientBookings(): BookingDto[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
