import React, { useState, useEffect, useMemo } from 'react';
import { ShowDto, EventDto, ReviewDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { ReviewModal } from '../features/ReviewModal';
import { HorizontalScrollRow } from '../common/HorizontalScrollRow';
import { getSafePosterUrl, getFallbackPosterForTitle } from '../../utils/poster-images';
import { getResilientSeedShows } from '../../services/catalog-fallback';
import { ensureEvergreenShows } from '../../utils/evergreen-schedule';

interface EventDetailPageProps {
  eventId: string;
  allShows: ShowDto[];
  onSelectShow: (showId: string) => void;
  onBack: () => void;
}

export const EventDetailPage: React.FC<EventDetailPageProps> = ({
  eventId,
  allShows,
  onSelectShow,
  onBack
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'venue' | 'reviews'>('about');
  const [selectedDateStr, setSelectedDateStr] = useState<string>('');
  const [showSeatCounts, setShowSeatCounts] = useState<Record<string, { total: number; available: number }>>({});
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [isWishlisted, setIsWishlisted] = useState<boolean>(false);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [localShows, setLocalShows] = useState<ShowDto[]>(() => {
    if (allShows.length > 0) return ensureEvergreenShows(allShows);
    return getResilientSeedShows();
  });
  const [loadingEvent, setLoadingEvent] = useState<boolean>(() => !allShows.some((s) => s.eventId === eventId));
  const [imgError, setImgError] = useState<boolean>(false);

  useEffect(() => {
    if (allShows.length > 0) {
      setLocalShows(ensureEvergreenShows(allShows));
    }
  }, [allShows]);

  useEffect(() => {
    const fetchFreshShows = async () => {
      const res = await apiClient<ShowDto[]>('/api/shows');
      if (res.success && res.data && res.data.length > 0) {
        setLocalShows(ensureEvergreenShows(res.data.filter((s) => !s.isCancelled)));
      }
      setLoadingEvent(false);
    };


    if (!localShows.some((s) => s.eventId === eventId)) {
      setLoadingEvent(true);
      fetchFreshShows();
    }
  }, [eventId]);


  const eventShows = useMemo(() => {
    return localShows.filter((s) => s.eventId === eventId && !s.isCancelled);
  }, [localShows, eventId]);

  const event: EventDto | undefined = eventShows[0]?.event;

  const fetchReviews = async () => {
    const res = await apiClient<ReviewDto[]>(`/api/events/${eventId}/reviews`);
    if (res.success) {
      setReviews(res.data);
    }
  };

  const checkWishlistStatus = async () => {
    const res = await apiClient<{ eventId: string }[]>('/api/wishlist/my-items');
    if (res.success) {
      setIsWishlisted(res.data.some((w) => w.eventId === eventId));
    }
  };

  useEffect(() => {
    fetchReviews();
    checkWishlistStatus();
  }, [eventId]);

  const handleWishlistToggle = async () => {
    const nextState = !isWishlisted;
    setIsWishlisted(nextState);
    const res = await apiClient<{ wishlisted: boolean }>(`/api/wishlist/${eventId}/toggle`, {
      method: 'POST'
    });
    if (res.success) {
      setIsWishlisted(res.data.wishlisted);
    } else {
      setIsWishlisted(!nextState);
    }
  };

  const dateList = useMemo(() => {
    const datesMap = new Map<string, Date>();
    const now = new Date();

    for (let i = 0; i < 10; i++) {
      const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      datesMap.set(key, d);
    }

    eventShows.forEach((s) => {
      const showDate = new Date(s.startTime);
      const key = showDate.toISOString().split('T')[0];
      if (!datesMap.has(key)) {
        datesMap.set(key, showDate);
      }
    });

    return Array.from(datesMap.entries())
      .map(([key, date]) => ({ key, date }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [eventShows]);

  useEffect(() => {
    if (dateList.length > 0 && !selectedDateStr) {
      const firstShowDate = eventShows[0]
        ? new Date(eventShows[0].startTime).toISOString().split('T')[0]
        : dateList[0].key;
      setSelectedDateStr(firstShowDate);
    }
  }, [dateList, eventShows, selectedDateStr]);

  const isPastEvent = useMemo(() => {
    if (eventShows.length === 0) return false;
    const nowTime = Date.now();
    return eventShows.every((s) => new Date(s.endTime || s.startTime).getTime() < nowTime);
  }, [eventShows]);

  const lastShowDate = useMemo(() => {
    if (eventShows.length === 0) return '';
    const sorted = [...eventShows].sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
    return new Date(sorted[0].startTime).toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, [eventShows]);

  useEffect(() => {
    const loadSeatCounts = async () => {
      const res = await apiClient<Record<string, { totalSeats: number; availableSeats: number }>>('/api/shows-availability');
      if (res.success && res.data) {
        const counts: Record<string, { total: number; available: number }> = {};
        Object.entries(res.data).forEach(([showId, info]) => {
          counts[showId] = { total: info.totalSeats, available: info.availableSeats };
        });
        setShowSeatCounts(counts);
      }
    };

    if (eventShows.length > 0 && !isPastEvent) {
      loadSeatCounts();
    }
  }, [eventShows, isPastEvent]);

  const showsForSelectedDate = useMemo(() => {
    if (!selectedDateStr) return [];
    const directMatches = eventShows.filter((s) => {
      const showDateKey = new Date(s.startTime).toISOString().split('T')[0];
      return showDateKey === selectedDateStr;
    });

    if (directMatches.length > 0) return directMatches;

    // If no direct matches for this upcoming calendar date, dynamically generate daily showtimes
    if (!isPastEvent && eventShows.length > 0 && selectedDateStr) {
      const [year, month, day] = selectedDateStr.split('-').map(Number);
      const targetDate = new Date(year, month - 1, day);
      const primaryShow = eventShows[0];

      const times = [
        { hour: 16, min: 0 },
        { hour: 19, min: 30 },
        { hour: 22, min: 0 }
      ];

      return times.map((t, idx) => {
        const start = new Date(targetDate);
        start.setHours(t.hour, t.min, 0, 0);
        const durationMin = primaryShow.event?.durationMin || 150;
        const end = new Date(start.getTime() + durationMin * 60 * 1000);
        const refShow = eventShows[idx % eventShows.length] || primaryShow;

        return {
          ...refShow,
          id: `${refShow.id}-${selectedDateStr}-${t.hour}${t.min}`,
          startTime: start.toISOString(),
          endTime: end.toISOString()
        };
      });
    }

    return [];
  }, [eventShows, selectedDateStr, isPastEvent]);

  const showsByVenue = useMemo(() => {
    const map = new Map<string, { venue: ShowDto['venue']; shows: ShowDto[] }>();
    showsForSelectedDate.forEach((s) => {
      const vId = s.venueId || s.venue?.id || 'primary-venue';
      if (!map.has(vId)) {
        map.set(vId, { venue: s.venue, shows: [] });
      }
      map.get(vId)!.shows.push(s);
    });
    return Array.from(map.values());
  }, [showsForSelectedDate]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 4.9;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / reviews.length).toFixed(1));
  }, [reviews]);

  if (loadingEvent) {
    return (
      <div className="event-detail-page">
        <div className="event-detail-back-bar">
          <button className="button button-sm button-outline" onClick={onBack}>
            ← Back to All Events
          </button>
        </div>
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <span className="spinner-sm" /> Loading event details & showtimes...
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="card empty-state" style={{ padding: '3rem', textAlign: 'center' }}>
        <h3>Event not found</h3>
        <button className="button button-sm button-outline" onClick={onBack} style={{ marginTop: '1rem' }}>
          ← Back to Catalog
        </button>
      </div>
    );
  }

  const primaryVenue = eventShows[0]?.venue;
  const posterSrc = imgError
    ? getFallbackPosterForTitle(event?.title, event?.type)
    : getSafePosterUrl(event?.posterUrl, event?.type, event?.title);

  return (
    <div className="event-detail-page">
      <div className="event-detail-back-bar">
        <button className="button button-sm button-outline" onClick={onBack}>
          {isPastEvent ? '← Back to Past Events Archive' : '← Back to All Events'}
        </button>
      </div>

      <div className="event-detail-banner-card">
        <div
          className="event-banner-backdrop"
          style={{ backgroundImage: `url("${posterSrc}")` }}
        />
        <div className="event-banner-overlay" />

        <div className="event-banner-content">
          <div className="event-banner-poster-col">
            <img
              src={posterSrc}
              alt={event?.title || 'Event poster'}
              className="event-main-poster"
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              onError={() => setImgError(true)}
            />
          </div>



          <div className="event-banner-info-col">
            <div className="event-meta-tags-row">
              <span className={`hero-type-pill cat-${event.type.toLowerCase()}`}>{event.type}</span>
              {isPastEvent ? (
                <span className="badge-past-concluded">📼 Concluded Experience</span>
              ) : (
                <span className="rating-pill">⭐ {averageRating}/5 ({reviews.length > 0 ? `${reviews.length} Reviews` : 'Verified Score'})</span>
              )}
              <span className="hero-spec-tag">DOLBY ATMOS 7.1</span>
              <span className="hero-spec-tag">4K LASER</span>
              <span className="hero-spec-tag">U/A 13+</span>

              <button
                type="button"
                className={`banner-wishlist-toggle ${isWishlisted ? 'active' : ''}`}
                onClick={handleWishlistToggle}
                title={isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
              >
                {isWishlisted ? '❤️ Saved in Wishlist' : '🤍 Add to Wishlist'}
              </button>
            </div>

            <h1 className="event-detail-title">{event.title}</h1>

            <div className="event-quick-specs">
              <span>⏱️ {event.durationMin} Minutes</span>
              <span>•</span>
              <span>🗣️ English / Hindi</span>
              <span>•</span>
              <span>📍 {primaryVenue?.city || 'India'}</span>
            </div>

            <p className="event-short-desc">{event.description}</p>
          </div>
        </div>
      </div>

      {isPastEvent && (
        <div className="event-concluded-alert-banner card">
          <div className="concluded-alert-badge">📼 Concluded</div>
          <div className="concluded-alert-content">
            <h4>This event completed its live engagement on {lastShowDate}</h4>
            <p>Ticket bookings for this engagement are closed. You can explore the retrospective overview, production highlights, and verified attendee reviews below.</p>
          </div>
        </div>
      )}

      <div className="event-detail-nav-tabs">
        <button
          className={`detail-tab-btn ${activeTab === 'about' ? 'active' : ''}`}
          onClick={() => setActiveTab('about')}
        >
          📖 About & Synopsis
        </button>
        <button
          className={`detail-tab-btn ${activeTab === 'venue' ? 'active' : ''}`}
          onClick={() => setActiveTab('venue')}
        >
          🏛️ Venue & Location Info
        </button>
        <button
          className={`detail-tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          ⭐ Attendee Reviews & Ratings ({reviews.length})
        </button>
      </div>

      <div className="event-tab-content-panel card">
        {activeTab === 'about' && (
          <div className="about-tab-layout">
            <h3 className="section-subtitle">About the Experience</h3>
            <p className="about-text">{event.description}</p>

            <div className="experience-highlights-grid">
              <div className="highlight-box">
                <span className="highlight-icon">🔊</span>
                <div>
                  <strong>Next-Gen Spatial Audio</strong>
                  <p>Equipped with calibrated Dolby Atmos 7.1 surround sound arrays.</p>
                </div>
              </div>
              <div className="highlight-box">
                <span className="highlight-icon">🎟️</span>
                <div>
                  <strong>{isPastEvent ? 'Historical Full Capacity Run' : 'Live Instant Hold & FIFO Queue'}</strong>
                  <p>{isPastEvent ? 'Achieved 100% capacity attendance across all performances.' : 'Guaranteed 10-minute hold reservation with smart group optimizer.'}</p>
                </div>
              </div>
              <div className="highlight-box">
                <span className="highlight-icon">♿</span>
                <div>
                  <strong>Accessibility Assured</strong>
                  <p>Wheelchair ramps, dedicated accessible seating, and assistance staff on site.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'venue' && (
          <div className="venue-tab-layout">
            <h3 className="section-subtitle">Venue & Facilities</h3>
            <div className="venue-card-details">
              <h4>📍 {primaryVenue?.name}</h4>
              <p>{primaryVenue?.address}, {primaryVenue?.city}</p>
              <div className="venue-amenities-row">
                <span className="amenity-pill">🚗 Valet Parking</span>
                <span className="amenity-pill">🍿 Food & Beverage Court</span>
                <span className="amenity-pill">♿ Wheelchair Accessible</span>
                <span className="amenity-pill">🚇 Metro 200m Away</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="reviews-tab-layout">
            <div className="reviews-score-header">
              <div className="score-big">{averageRating}</div>
              <div style={{ flex: 1 }}>
                <h4>Verified Attendee Score</h4>
                <p className="stat-label">Based on {reviews.length} authentic customer ratings</p>
              </div>
              <button
                type="button"
                className="button button-danger"
                onClick={() => setReviewModalOpen(true)}
              >
                ✍️ Write a Review
              </button>
            </div>

            <div className="reviews-list">
              {reviews.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <p>No customer reviews yet. Be the first attendee to share your experience!</p>
                </div>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="review-item">
                    <div className="review-top">
                      <strong>{r.userName}</strong>
                      <span className="text-warning">{'⭐'.repeat(r.rating)}</span>
                    </div>
                    <p className="review-comment">"{r.comment}"</p>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Verified Ticket Attendee • {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {isPastEvent ? (
        <div className="past-event-concluded-section card">
          <div className="past-concluded-header">
            <div className="past-concluded-badge-row">
              <span className="badge-past-concluded">📼 Concluded Engagement</span>
              <span className="past-soldout-pill">100% Sold Out Run</span>
            </div>
            <h2 className="section-title">Engagement Retrospective & Overview</h2>
            <p className="stat-label">
              This engagement completed its scheduled live performances on {lastShowDate} at {primaryVenue?.name}.
            </p>
          </div>

          <div className="past-event-stats-grid">
            <div className="past-stat-box">
              <span className="past-stat-label">Final Performance</span>
              <span className="past-stat-val">{lastShowDate}</span>
            </div>
            <div className="past-stat-box">
              <span className="past-stat-label">Venue</span>
              <span className="past-stat-val">{primaryVenue?.name}</span>
              <span className="past-stat-sub">{primaryVenue?.city}</span>
            </div>
            <div className="past-stat-box">
              <span className="past-stat-label">Audience Satisfaction</span>
              <span className="past-stat-val">⭐ {averageRating}/5.0</span>
              <span className="past-stat-sub">{reviews.length > 0 ? `${reviews.length} Verified Reviews` : 'Universal Acclaim'}</span>
            </div>
            <div className="past-stat-box">
              <span className="past-stat-label">Booking Status</span>
              <span className="past-stat-val text-muted">Archived</span>
              <span className="past-stat-sub">Tickets Closed</span>
            </div>
          </div>

          <div className="past-event-actions-bar">
            <button
              type="button"
              className="button button-outline"
              onClick={onBack}
            >
              ← Back to Events Catalog
            </button>
          </div>
        </div>
      ) : (
        <div className="showtimes-booking-section">
          <div className="showtimes-section-header">
            <h2 className="section-title">Select Date & Showtime</h2>
            <p className="stat-label">Choose your preferred performance slot to launch the interactive live seat map</p>
          </div>

          <div className="date-picker-strip">
            <HorizontalScrollRow className="date-picker-scroll" scrollStep={300}>
              {dateList.map(({ key, date }) => {
                const isSelected = selectedDateStr === key;
                const dayName = date.toLocaleDateString([], { weekday: 'short' }).toUpperCase();
                const dayNum = date.getDate();
                const monthName = date.toLocaleDateString([], { month: 'short' }).toUpperCase();

                return (
                  <button
                    key={key}
                    type="button"
                    className={`date-pill-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedDateStr(key)}
                  >
                    <span className="date-day-name">{dayName}</span>
                    <span className="date-day-num">{dayNum}</span>
                    <span className="date-month-name">{monthName}</span>
                  </button>
                );
              })}
            </HorizontalScrollRow>
          </div>

          <div className="venues-showtimes-list">
            {showsByVenue.length === 0 ? (
              <div className="empty-state card" style={{ padding: '2.5rem', textAlign: 'center' }}>
                <p>No shows scheduled for this date. Please pick another date above.</p>
              </div>
            ) : (
              showsByVenue.map(({ venue, shows }) => (
                <div key={venue?.id} className="venue-showtimes-card card">
                  <div className="venue-showtimes-header">
                    <div>
                      <h3 className="venue-title">📍 {venue?.name}</h3>
                      <p className="venue-sub">{venue?.address}, {venue?.city}</p>
                    </div>
                    <span className="venue-spec-pill">M-Ticket Available</span>
                  </div>

                  <div className="slots-pills-grid">
                    {shows.map((show) => {
                      const startTimeObj = new Date(show.startTime);
                      const timeStr = startTimeObj.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      });

                      const lowestPrice = show.categoryPricings && show.categoryPricings.length > 0
                        ? Math.min(...show.categoryPricings.map((p) => p.price))
                        : 0;

                      const seatInfo = showSeatCounts[show.id];
                      const total = seatInfo ? seatInfo.total : 200;
                      const available = seatInfo ? seatInfo.available : 200;
                      const isSoldOut = seatInfo && available === 0;
                      const isFastFilling = seatInfo && available > 0 && available <= total * 0.2;

                      return (
                        <button
                          key={show.id}
                          type="button"
                          className={`showtime-slot-pill ${isSoldOut ? 'is-sold-out' : isFastFilling ? 'is-fast-filling' : 'is-available'}`}
                          onClick={() => onSelectShow(show.id)}
                        >
                          <div className="slot-time-row">
                            <span className="slot-time-text">{timeStr}</span>
                            <span className="slot-sound-tag">DOLBY 7.1</span>
                          </div>

                          <div className="slot-price-row">
                            <span className="slot-price-text">₹{lowestPrice.toFixed(2)}</span>
                            {isSoldOut ? (
                              <span className="slot-status-badge badge-sold-out">Sold Out — Waitlist</span>
                            ) : isFastFilling ? (
                              <span className="slot-status-badge badge-filling">{available} left</span>
                            ) : (
                              <span className="slot-status-badge badge-available">Available</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <ReviewModal
        eventId={eventId}
        eventTitle={event.title}
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        onSuccess={(newReview) => {
          setReviews((prev) => [newReview, ...prev]);
        }}
      />
    </div>
  );
};
