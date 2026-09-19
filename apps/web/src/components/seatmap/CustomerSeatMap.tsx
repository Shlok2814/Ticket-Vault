import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShowSeatMapDto,
  ShowLiveSeatDto,
  CustomerSeatStatus,
  SeatHoldResult,
  SeatHoldPayload,
  SeatReleasePayload,
  SeatBookedPayload,
  WaitlistUpdatePayload,
  WaitlistOfferPayload,
  WaitlistEntryDto,
  SeatCategory,
  BookingDto
} from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { createShowsSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { CheckoutPage } from '../checkout/CheckoutPage';
import { BookingConfirmation } from '../checkout/BookingConfirmation';
import { JoinWaitlistModal } from '../waitlist/JoinWaitlistModal';
import { WaitlistStatusCard } from '../waitlist/WaitlistStatusCard';
import { BestSeatsFinder } from './BestSeatsFinder';
import { SkeletonSeatMap } from '../common/Skeleton';
import { AuthModal } from '../auth/AuthModal';
import {
  getResilientSeatMap,
  resilientHoldSeat,
  resilientReleaseSeat
} from '../../services/seatmap-fallback';

const seatmapCache = new Map<string, ShowSeatMapDto>();

interface CustomerSeatMapProps {
  showId: string;
  onBack: () => void;
}

export const CustomerSeatMap: React.FC<CustomerSeatMapProps> = ({ showId, onBack }) => {
  const { user } = useAuth();

  const [seatMapData, setSeatMapData] = useState<ShowSeatMapDto>(() => {
    const mem = seatmapCache.get(showId);
    if (mem && mem.seats && mem.seats.length > 0 && mem.show) return mem;
    try {
      const stored = sessionStorage.getItem(`ticketvault_seatmap_${showId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.seats && parsed.seats.length > 0 && parsed.show) return parsed;
      }
    } catch {}
    return getResilientSeatMap(showId, user?.id);
  });

  const [seats, setSeats] = useState<ShowLiveSeatDto[]>(() => {
    const mem = seatmapCache.get(showId);
    if (mem && mem.seats && mem.seats.length > 0) return mem.seats;
    try {
      const stored = sessionStorage.getItem(`ticketvault_seatmap_${showId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.seats && parsed.seats.length > 0) return parsed.seats;
      }
    } catch {}
    return getResilientSeatMap(showId, user?.id).seats;
  });

  const [userHoldExpiresAt, setUserHoldExpiresAt] = useState<string | null>(() => {
    return seatMapData?.userHoldExpiresAt || null;
  });
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'error' | 'success' | 'warning'; text: string } | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [hoveredSeat, setHoveredSeat] = useState<ShowLiveSeatDto | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDto | null>(null);
  const [highlightedSeatIds, setHighlightedSeatIds] = useState<string[]>([]);
  const [accessibleOnlyFilter, setAccessibleOnlyFilter] = useState<boolean>(false);
  const [screenReaderAnnouncement, setScreenReaderAnnouncement] = useState<string>('');
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(0);

  const [waitlistModalOpen, setWaitlistModalOpen] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [targetWaitlistCategory, setTargetWaitlistCategory] = useState<SeatCategory>(SeatCategory.STANDARD);
  const [myWaitlists, setMyWaitlists] = useState<WaitlistEntryDto[]>([]);

  const mountTimestampRef = useRef<number>(Date.now());
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string, type: 'error' | 'success' | 'warning' = 'error') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage({ text, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const fetchSeatMap = async () => {
    try {
      const res = await apiClient<ShowSeatMapDto>(`/api/shows/${showId}/seatmap`);
      if (res.success && res.data && res.data.seats && res.data.seats.length > 0 && res.data.show) {
        seatmapCache.set(showId, res.data);
        try {
          sessionStorage.setItem(`ticketvault_seatmap_${showId}`, JSON.stringify(res.data));
        } catch {}
        setSeatMapData(res.data);
        setSeats(res.data.seats);
        setUserHoldExpiresAt(res.data.userHoldExpiresAt || null);
      } else {
        const fallback = getResilientSeatMap(showId, user?.id);
        setSeatMapData(fallback);
        setSeats(fallback.seats);
        setUserHoldExpiresAt(fallback.userHoldExpiresAt || null);
      }
    } catch {
      const fallback = getResilientSeatMap(showId, user?.id);
      setSeatMapData(fallback);
      setSeats(fallback.seats);
      setUserHoldExpiresAt(fallback.userHoldExpiresAt || null);
    }
  };

  const fetchUserWaitlists = async () => {
    if (!user) return;
    try {
      const res = await apiClient<WaitlistEntryDto[]>('/api/waitlist/my-entries');
      if (res.success && res.data) {
        setMyWaitlists(res.data.filter((w) => w.showId === showId));
      }
    } catch {}
  };

  useEffect(() => {
    const initialMap = seatmapCache.get(showId) || getResilientSeatMap(showId, user?.id);
    setSeatMapData(initialMap);
    setSeats(initialMap.seats);
    setUserHoldExpiresAt(initialMap.userHoldExpiresAt || null);

    fetchSeatMap();
    fetchUserWaitlists();

    const socket = createShowsSocket();
    socket.connect();

    const handleSyncOnConnect = () => {
      socket.emit('show:join', showId);
      fetchSeatMap();
      fetchUserWaitlists();
    };

    socket.on('connect', handleSyncOnConnect);

    socket.on('seat:held', (payload: SeatHoldPayload) => {
      if (payload.showId !== showId) return;

      setSeats((prevSeats) =>
        prevSeats.map((s) => {
          if (s.id !== payload.seatId) return s;
          const isMe = user && payload.userId === user.id;
          return {
            ...s,
            status: isMe ? CustomerSeatStatus.HELD_BY_YOU : CustomerSeatStatus.HELD_BY_OTHER,
            heldExpiresAt: new Date(payload.expiresAt).toISOString()
          };
        })
      );
    });

    socket.on('seat:released', (payload: SeatReleasePayload) => {
      if (payload.showId !== showId) return;

      setSeats((prevSeats) =>
        prevSeats.map((s) => {
          if (s.id !== payload.seatId) return s;
          return {
            ...s,
            status: CustomerSeatStatus.AVAILABLE,
            heldExpiresAt: null
          };
        })
      );
    });

    socket.on('seat:booked', (payload: SeatBookedPayload) => {
      if (payload.showId !== showId) return;

      setSeats((prevSeats) =>
        prevSeats.map((s) => {
          if (!payload.seatIds.includes(s.id)) return s;
          return {
            ...s,
            status: CustomerSeatStatus.BOOKED,
            heldExpiresAt: null
          };
        })
      );
    });

    socket.on('waitlist:offered', (payload: WaitlistOfferPayload) => {
      if (payload.showId !== showId) return;
      if (user && payload.userId === user.id) {
        showToast('Seats freed up in your waitlist category! Claim your offer now.', 'success');
        fetchUserWaitlists();
        fetchSeatMap();
      }
    });

    socket.on('waitlist:updated', (payload: WaitlistUpdatePayload) => {
      if (payload.showId !== showId) return;
      if (user && payload.userId === user.id) {
        fetchUserWaitlists();
      }
    });

    return () => {
      socket.emit('show:leave', showId);
      socket.disconnect();
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [showId, user]);

  useEffect(() => {
    if (!userHoldExpiresAt) {
      setTimeRemainingSeconds(0);
      return;
    }

    const interval = setInterval(() => {
      const remainingMs = new Date(userHoldExpiresAt).getTime() - Date.now();
      const secs = Math.max(0, Math.floor(remainingMs / 1000));
      setTimeRemainingSeconds(secs);

      if (secs === 0) {
        clearInterval(interval);
        showToast('Your seat hold has expired. Seats have been returned to available inventory.', 'warning');
        setIsCheckingOut(false);
        fetchSeatMap();
      }
    }, 1000);

    const initialMs = new Date(userHoldExpiresAt).getTime() - Date.now();
    setTimeRemainingSeconds(Math.max(0, Math.floor(initialMs / 1000)));

    return () => clearInterval(interval);
  }, [userHoldExpiresAt]);

  const handleSeatClick = async (seat: ShowLiveSeatDto) => {
    if (seat.status === CustomerSeatStatus.BOOKED) {
      showToast('This seat is already booked', 'warning');
      return;
    }

    if (seat.status === CustomerSeatStatus.HELD_BY_OTHER) {
      showToast('This seat is currently held by another customer', 'warning');
      return;
    }

    if (actionInProgress === seat.id) return;
    setActionInProgress(seat.id);

    if (seat.status === CustomerSeatStatus.AVAILABLE) {
      const currentHeldCount = seats.filter((s) => s.status === CustomerSeatStatus.HELD_BY_YOU).length;
      const maxAllowed = seatMapData?.show?.maxSeatsPerUser ?? 8;

      if (currentHeldCount >= maxAllowed) {
        showToast(`You can hold a maximum of ${maxAllowed} seats at once`, 'warning');
        setActionInProgress(null);
        return;
      }

      // 1. Optimistic resilient hold
      const localHold = resilientHoldSeat(showId, seat.id, user?.id);
      const expiresAtIso = new Date(localHold.expiresAt).toISOString();
      setUserHoldExpiresAt(expiresAtIso);
      setSeats((prev) =>
        prev.map((s) =>
          s.id === seat.id
            ? { ...s, status: CustomerSeatStatus.HELD_BY_YOU, heldExpiresAt: expiresAtIso }
            : s
        )
      );
      setScreenReaderAnnouncement(`Held seat Row ${seat.rowLabel}, Seat ${seat.seatNumber}.`);

      // 2. Sync with backend API if user is authenticated
      if (user) {
        try {
          const res = await apiClient<SeatHoldResult>(`/api/shows/${showId}/seats/${seat.id}/hold`, {
            method: 'POST',
            headers: {
              'x-poi-timestamp': String(mountTimestampRef.current)
            }
          });

          if (res.success && res.data) {
            const serverExpiresAt = new Date(res.data.expiresAt).toISOString();
            setUserHoldExpiresAt(serverExpiresAt);
            setSeats((prev) =>
              prev.map((s) =>
                s.id === seat.id
                  ? { ...s, status: CustomerSeatStatus.HELD_BY_YOU, heldExpiresAt: serverExpiresAt }
                  : s
              )
            );
          }
        } catch {}
      }
    } else if (seat.status === CustomerSeatStatus.HELD_BY_YOU) {
      // 1. Optimistic resilient release
      resilientReleaseSeat(showId, seat.id);
      setSeats((prev) =>
        prev.map((s) => (s.id === seat.id ? { ...s, status: CustomerSeatStatus.AVAILABLE, heldExpiresAt: null } : s))
      );
      setScreenReaderAnnouncement(`Released seat Row ${seat.rowLabel}, Seat ${seat.seatNumber}.`);

      // 2. Sync with backend API if user is authenticated
      if (user) {
        try {
          await apiClient<{ released: boolean }>(`/api/shows/${showId}/seats/${seat.id}/release`, {
            method: 'POST'
          });
        } catch {}
      }
    }

    setActionInProgress(null);
  };

  const handleSeatKeyDown = (e: React.KeyboardEvent, seat: ShowLiveSeatDto) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSeatClick(seat);
      return;
    }

    let targetSeat: ShowLiveSeatDto | undefined;
    if (e.key === 'ArrowRight') {
      targetSeat = seats.find((s) => s.gridRow === seat.gridRow && s.gridCol === seat.gridCol + 1);
    } else if (e.key === 'ArrowLeft') {
      targetSeat = seats.find((s) => s.gridRow === seat.gridRow && s.gridCol === seat.gridCol - 1);
    } else if (e.key === 'ArrowDown') {
      targetSeat = seats.find((s) => s.gridRow === seat.gridRow + 1 && s.gridCol === seat.gridCol);
    } else if (e.key === 'ArrowUp') {
      targetSeat = seats.find((s) => s.gridRow === seat.gridRow - 1 && s.gridCol === seat.gridCol);
    }

    if (targetSeat) {
      e.preventDefault();
      const el = document.getElementById(`seat-btn-${targetSeat.id}`);
      el?.focus();
    }
  };

  const handleBatchHoldSuccess = (heldSeatIds: string[], expiresAt: number) => {
    const expiresAtIso = new Date(expiresAt).toISOString();
    setUserHoldExpiresAt(expiresAtIso);

    heldSeatIds.forEach((id) => resilientHoldSeat(showId, id, user?.id));

    setSeats((prev) =>
      prev.map((s) => {
        if (heldSeatIds.includes(s.id)) {
          return {
            ...s,
            status: CustomerSeatStatus.HELD_BY_YOU,
            heldExpiresAt: expiresAtIso
          };
        }
        return s;
      })
    );

    showToast(`Successfully held ${heldSeatIds.length} seats for your group!`, 'success');
  };

  const mySelectedSeats = seats.filter((s) => s.status === CustomerSeatStatus.HELD_BY_YOU);
  const totalPrice = mySelectedSeats.reduce((sum, s) => sum + s.price, 0);

  const formatMinutes = (totalSecs: number) => {
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (confirmedBooking) {
    return (
      <BookingConfirmation
        booking={confirmedBooking}
        onDone={() => {
          setConfirmedBooking(null);
          onBack();
        }}
      />
    );
  }

  if (isCheckingOut && seatMapData && user) {
    return (
      <CheckoutPage
        show={seatMapData.show}
        heldSeats={mySelectedSeats}
        expiresAt={userHoldExpiresAt}
        onCancel={() => setIsCheckingOut(false)}
        onDone={(booking) => {
          setIsCheckingOut(false);
          setConfirmedBooking(booking);
        }}
      />
    );
  }

  const getCatUpper = (cat: unknown): string => String(cat || '').toUpperCase();

  const effectiveSeats: ShowLiveSeatDto[] = useMemo(() => {
    if (seats && seats.length > 0) return seats;
    const fb = getResilientSeatMap(showId, user?.id);
    return fb.seats;
  }, [seats, showId, user?.id]);

  const displayedSeats: ShowLiveSeatDto[] = accessibleOnlyFilter
    ? effectiveSeats.filter((s: ShowLiveSeatDto) => s.isAccessible)
    : effectiveSeats;

  const premiumSeats = displayedSeats.filter((s: ShowLiveSeatDto) => getCatUpper(s.category) === 'PREMIUM');
  const standardSeats = displayedSeats.filter((s: ShowLiveSeatDto) => getCatUpper(s.category) === 'STANDARD');
  const economySeats = displayedSeats.filter((s: ShowLiveSeatDto) => getCatUpper(s.category) === 'ECONOMY');

  const finalPremiumSeats = premiumSeats.length > 0 ? premiumSeats : displayedSeats.filter((s: ShowLiveSeatDto) => s.gridRow <= 2);
  const finalEconomySeats = economySeats.length > 0 ? economySeats : displayedSeats.filter((s: ShowLiveSeatDto) => s.gridRow >= 8);
  const finalStandardSeats = standardSeats.length > 0 ? standardSeats : displayedSeats.filter((s: ShowLiveSeatDto) => s.gridRow > 2 && s.gridRow < 8);

  const getPriceForCat = (cat: SeatCategory | string) => {
    const targetCat = getCatUpper(cat);
    const p = seatMapData?.show?.categoryPricings?.find((cp) => getCatUpper(cp.category) === targetCat);
    if (p && typeof p.price === 'number' && !isNaN(p.price) && p.price > 0) return `₹${p.price.toFixed(2)}`;
    const foundInSeats = effectiveSeats.find((s: ShowLiveSeatDto) => getCatUpper(s.category) === targetCat);
    if (foundInSeats && typeof foundInSeats.price === 'number' && !isNaN(foundInSeats.price) && foundInSeats.price > 0) {
      return `₹${foundInSeats.price.toFixed(2)}`;
    }
    if (targetCat === 'PREMIUM') return '₹450.00';
    if (targetCat === 'ECONOMY') return '₹180.00';
    return '₹280.00';
  };

  return (
    <div className="seatmap-view-container">
      <div className="sr-only" aria-live="polite" role="status">
        {screenReaderAnnouncement}
      </div>

      {toastMessage && (
        <div className={`floating-toast toast-${toastMessage.type}`} role="alert">
          <span>{toastMessage.type === 'error' ? '❌' : toastMessage.type === 'warning' ? '⚠️' : '✅'}</span>
          <span>{toastMessage.text}</span>
          <button className="toast-close" onClick={() => setToastMessage(null)}>
            ✕
          </button>
        </div>
      )}

      <div className="seatmap-nav-header">
        <button className="button button-outline button-sm" onClick={onBack}>
          ← Back to Showtimes
        </button>

        <div className="seatmap-show-summary">
          <h2 className="seatmap-title">
            {seatMapData?.show?.event?.title || 'Live Spectacle Experience'}
          </h2>
          <p className="seatmap-meta">
            📍 {seatMapData?.show?.venue?.name || 'Grand Horizon Arena'} •{' '}
            {new Date(seatMapData?.show?.startTime || Date.now()).toLocaleDateString([], {
              weekday: 'short',
              month: 'short',
              day: 'numeric'
            })}{' '}
            at{' '}
            {new Date(seatMapData?.show?.startTime || Date.now()).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>

        <label className="accessible-toggle-label">
          <input
            type="checkbox"
            checked={accessibleOnlyFilter}
            onChange={(e) => setAccessibleOnlyFilter(e.target.checked)}
            aria-label="Filter only wheelchair accessible seats"
          />
          <span>♿ Accessible Only</span>
        </label>
      </div>

      <div className="seatmap-horizontal-legend-strip card">
        <div className="legend-items-row">
          <div className="legend-chip">
            <span className="seat-sample seat-sample-avail" />
            <span>Available</span>
          </div>
          <div className="legend-chip">
            <span className="seat-sample seat-sample-selected" />
            <span>Selected</span>
          </div>
          <div className="legend-chip">
            <span className="seat-sample seat-sample-held" />
            <span>In Another Cart</span>
          </div>
          <div className="legend-chip">
            <span className="seat-sample seat-sample-sold" />
            <span>Sold</span>
          </div>
          <div className="legend-chip">
            <span className="seat-sample seat-sample-acc">♿</span>
            <span>Accessible</span>
          </div>
        </div>

        <div className="legend-tier-pills-row">
          <span className="tier-price-pill pill-premium">⭐ Premium: {getPriceForCat(SeatCategory.PREMIUM)}</span>
          <span className="tier-price-pill pill-standard">🎟️ Standard: {getPriceForCat(SeatCategory.STANDARD)}</span>
          <span className="tier-price-pill pill-economy">🍿 Economy: {getPriceForCat(SeatCategory.ECONOMY)}</span>
        </div>
      </div>

      {myWaitlists.map((entry) => (
        <WaitlistStatusCard
          key={entry.id}
          entry={entry}
          onLeave={() => fetchUserWaitlists()}
          onOfferAccepted={(b) => setConfirmedBooking(b)}
        />
      ))}

      {effectiveSeats.length > 0 && (
        <BestSeatsFinder
          showId={showId}
          seats={effectiveSeats}
          onHighlightSeats={(ids) => setHighlightedSeatIds(ids)}
          onBatchHoldSuccess={handleBatchHoldSuccess}
          onError={(err) => showToast(err, 'error')}
        />
      )}

      <div className="seatmap-cinema-viewport card">
        <div className="canvas-zoom-controls">
          <button className="zoom-btn" onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))} title="Zoom In">
            +
          </button>
          <span className="zoom-indicator">{Math.round(zoom * 100)}%</span>
          <button className="zoom-btn" onClick={() => setZoom((z) => Math.max(0.65, z - 0.1))} title="Zoom Out">
            -
          </button>
          <button className="zoom-btn" onClick={() => setZoom(1)} title="Reset Zoom">
            Reset
          </button>
        </div>

        <div
          className="cinema-screen-canvas-wrapper"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
        >
          <div className="curved-screen-indicator">
            <div className="screen-arc-glow" />
            <span className="screen-arc-text">ALL EYES THIS WAY • CINEMA SCREEN</span>
          </div>

          {effectiveSeats.length === 0 ? (
            <SkeletonSeatMap />
          ) : displayedSeats.length === 0 ? (
            <div className="seatmap-empty-filter-state card">
              <span className="empty-filter-icon">♿</span>
              <h3 className="empty-filter-title">No Accessible Seats in this View</h3>
              <p className="empty-filter-desc">
                There are no designated wheelchair accessible seats for this filter combination.
              </p>
              <button
                type="button"
                className="button button-danger button-sm"
                onClick={() => setAccessibleOnlyFilter(false)}
              >
                Show All Available Seats
              </button>
            </div>
          ) : (
            <div className="categorized-seating-tiers">
              {finalPremiumSeats.length > 0 && (
                <div className="seating-tier-band tier-premium-band">
                  <div className="tier-band-header">
                    <span className="tier-band-title">⭐ PREMIUM RECLINERS</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className="tier-band-price">{getPriceForCat(SeatCategory.PREMIUM)}</span>
                      <button
                        type="button"
                        className="button button-sm button-ghost"
                        style={{ fontSize: '0.72rem', padding: '0.15rem 0.45rem' }}
                        onClick={() => {
                          setTargetWaitlistCategory(SeatCategory.PREMIUM);
                          setWaitlistModalOpen(true);
                        }}
                      >
                        ⚡ Waitlist
                      </button>
                    </div>
                  </div>
                  <div className="tier-seats-grid">
                    {finalPremiumSeats.map((seat) => renderSeatNode(seat))}
                  </div>
                </div>
              )}

              {finalStandardSeats.length > 0 && (
                <div className="seating-tier-band tier-standard-band">
                  <div className="tier-band-header">
                    <span className="tier-band-title">🎟️ STANDARD PRIME</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className="tier-band-price">{getPriceForCat(SeatCategory.STANDARD)}</span>
                      <button
                        type="button"
                        className="button button-sm button-ghost"
                        style={{ fontSize: '0.72rem', padding: '0.15rem 0.45rem' }}
                        onClick={() => {
                          setTargetWaitlistCategory(SeatCategory.STANDARD);
                          setWaitlistModalOpen(true);
                        }}
                      >
                        ⚡ Waitlist
                      </button>
                    </div>
                  </div>
                  <div className="tier-seats-grid">
                    {finalStandardSeats.map((seat) => renderSeatNode(seat))}
                  </div>
                </div>
              )}

              {finalEconomySeats.length > 0 && (
                <div className="seating-tier-band tier-economy-band">
                  <div className="tier-band-header">
                    <span className="tier-band-title">🍿 ECONOMY CLASSIC</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className="tier-band-price">{getPriceForCat(SeatCategory.ECONOMY)}</span>
                      <button
                        type="button"
                        className="button button-sm button-ghost"
                        style={{ fontSize: '0.72rem', padding: '0.15rem 0.45rem' }}
                        onClick={() => {
                          setTargetWaitlistCategory(SeatCategory.ECONOMY);
                          setWaitlistModalOpen(true);
                        }}
                      >
                        ⚡ Waitlist
                      </button>
                    </div>
                  </div>
                  <div className="tier-seats-grid">
                    {finalEconomySeats.map((seat) => renderSeatNode(seat))}
                  </div>
                </div>
              )}

              {finalPremiumSeats.length === 0 && finalStandardSeats.length === 0 && finalEconomySeats.length === 0 && (
                <div className="seating-tier-band tier-standard-band">
                  <div className="tier-band-header">
                    <span className="tier-band-title">🎟️ ALL AVAILABLE SEATS</span>
                    <span className="tier-band-price">{getPriceForCat(SeatCategory.STANDARD)}</span>
                  </div>
                  <div className="tier-seats-grid">
                    {displayedSeats.map((seat) => renderSeatNode(seat))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {hoveredSeat && (
          <div className="seat-tooltip" role="tooltip">
            <strong>
              Row {hoveredSeat.rowLabel} — Seat {hoveredSeat.seatNumber}
            </strong>
            <div>
              Tier: <span className="tooltip-cat">{hoveredSeat.category}</span> (₹{hoveredSeat.price.toFixed(2)})
            </div>
            <div>Status: {hoveredSeat.status.replace(/_/g, ' ')}</div>
            {hoveredSeat.isAccessible && <div className="tooltip-acc">♿ Wheelchair Accessible</div>}
          </div>
        )}
      </div>

      {mySelectedSeats.length > 0 && (
        <div className="sticky-booking-bottom-bar">
          <div className="bottom-bar-container">
            <div className="bottom-bar-left">
              <div className="selected-seats-chip-group">
                <span className="bottom-tickets-count">
                  {mySelectedSeats.length} {mySelectedSeats.length === 1 ? 'Ticket' : 'Tickets'}
                </span>
                <div className="bottom-seat-tags-scroll">
                  {mySelectedSeats.map((s) => (
                    <span key={s.id} className="bottom-seat-tag">
                      {s.rowLabel}{s.seatNumber}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bottom-price-summary">
                <span className="bottom-price-label">Total Amount</span>
                <span className="bottom-price-value">₹{totalPrice.toFixed(2)}</span>
              </div>
            </div>

            <div className="bottom-bar-right">
              {timeRemainingSeconds > 0 && (
                <div className="bottom-hold-timer-box">
                  <span className="bottom-timer-label">Seat Hold Expires In</span>
                  <span className="bottom-timer-clock">⏳ {formatMinutes(timeRemainingSeconds)}</span>
                </div>
              )}

              {!user ? (
                <button
                  type="button"
                  id="btn-signin-to-proceed"
                  className="button button-danger bottom-proceed-btn"
                  onClick={() => setAuthModalOpen(true)}
                  title="Please sign in to proceed to payment"
                >
                  <span>🔒 Sign In to Proceed</span>
                  <span className="btn-price-tag">₹{totalPrice.toFixed(2)}</span>
                  <span>→</span>
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-proceed-to-pay"
                  className="button button-danger bottom-proceed-btn"
                  onClick={() => setIsCheckingOut(true)}
                >
                  <span>Proceed to Pay</span>
                  <span className="btn-price-tag">₹{totalPrice.toFixed(2)}</span>
                  <span>→</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          setIsCheckingOut(true);
        }}
        title="Sign In to Complete Booking"
        subtitle="Please sign in or create an account to proceed to payment. Your selected seats will remain safely reserved."
      />

      {seatMapData && (
        <JoinWaitlistModal
          isOpen={waitlistModalOpen}
          show={seatMapData.show}
          initialCategory={targetWaitlistCategory}
          onClose={() => setWaitlistModalOpen(false)}
          onSuccess={(entry) => {
            fetchUserWaitlists();
            showToast(`Joined waitlist at queue position #${entry.queuePosition}!`, 'success');
          }}
        />
      )}
    </div>
  );

  function renderSeatNode(seat: ShowLiveSeatDto) {
    if (!seat) return null;
    const cat = String(seat.category || 'STANDARD').toLowerCase();
    let statusClass = `cat-${cat}`;

    if (seat.status === CustomerSeatStatus.HELD_BY_YOU) {
      statusClass = 'is-held-by-you';
    } else if (seat.status === CustomerSeatStatus.HELD_BY_OTHER) {
      statusClass = 'is-held-by-other';
    } else if (seat.status === CustomerSeatStatus.BOOKED) {
      statusClass = 'is-booked';
    }

    const accessibleClass = seat.isAccessible ? 'is-accessible' : '';
    const isHighlighted = highlightedSeatIds.includes(seat.id);
    const highlightClass = isHighlighted ? 'is-recommended-highlight' : '';

    const isHeldByYou = seat.status === CustomerSeatStatus.HELD_BY_YOU;
    const isAvailable = seat.status === CustomerSeatStatus.AVAILABLE;
    const accessibilityText = seat.isAccessible ? 'Wheelchair Accessible' : '';
    const priceNum = typeof seat.price === 'number' && !isNaN(seat.price) ? seat.price : 280;
    const statusText = String(seat.status || 'AVAILABLE').replace(/_/g, ' ');
    const rowStr = seat.rowLabel || 'A';
    const numStr = seat.seatNumber || 1;
    const ariaLabel = `Row ${rowStr}, Seat ${numStr}, ${seat.category || 'Standard'} Tier, ₹${priceNum.toFixed(2)}, ${accessibilityText}, ${statusText}. ${isAvailable ? 'Press Enter to select' : isHeldByYou ? 'Press Enter to release' : 'Unavailable'}`;

    return (
      <button
        id={`seat-btn-${seat.id}`}
        key={seat.id}
        className={`seat-node ${statusClass} ${accessibleClass} ${highlightClass}`}
        onClick={() => handleSeatClick(seat)}
        onKeyDown={(e) => handleSeatKeyDown(e, seat)}
        onMouseEnter={() => setHoveredSeat(seat)}
        onMouseLeave={() => setHoveredSeat(null)}
        role="gridcell"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-selected={isHeldByYou}
        disabled={seat.status === CustomerSeatStatus.BOOKED || seat.status === CustomerSeatStatus.HELD_BY_OTHER}
      >
        <span className="seat-label" aria-hidden="true">
          {rowStr}{numStr}
        </span>
        {seat.isAccessible && <span className="accessible-marker" aria-hidden="true">♿</span>}
      </button>
    );
  }
};
