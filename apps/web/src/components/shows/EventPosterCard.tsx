import React, { useState } from 'react';
import { ShowDto, ShowAvailabilityDto, EventType } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { FilmIcon, MusicIcon, TheatreIcon, TrophyIcon, MapPinIcon, CalendarIcon, HeartIcon } from '../common/Icons';

interface EventPosterCardProps {
  show: ShowDto;
  onSelectShow: (showId: string) => void;
  availability?: ShowAvailabilityDto;
  isWishlisted?: boolean;
  distanceKm?: number;
  isPast?: boolean;
  onWishlistToggle?: (eventId: string, state: boolean) => void;
}

export const EventPosterCard: React.FC<EventPosterCardProps> = ({
  show,
  onSelectShow,
  availability,
  isWishlisted = false,
  distanceKm,
  isPast = false,
  onWishlistToggle
}) => {
  const [wishlisted, setWishlisted] = useState<boolean>(isWishlisted);
  const [heartAnimating, setHeartAnimating] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const event = show.event;
  const lowestPrice = show.categoryPricings && show.categoryPricings.length > 0
    ? Math.min(...show.categoryPricings.map((p) => p.price))
    : 0;

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!event) return;

    setHeartAnimating(true);
    const nextState = !wishlisted;
    setWishlisted(nextState);

    const res = await apiClient<{ wishlisted: boolean }>(`/api/wishlist/${event.id}/toggle`, {
      method: 'POST'
    });

    if (res.success) {
      setWishlisted(res.data.wishlisted);
      onWishlistToggle?.(event.id, res.data.wishlisted);
    } else {
      setWishlisted(!nextState);
    }

    setTimeout(() => setHeartAnimating(false), 400);
  };

  const renderBadge = () => {
    if (isPast) {
      return <span className="poster-badge badge-past-concluded">📼 Concluded</span>;
    }

    if (!availability) return null;

    if (availability.badge === 'SOLD_OUT') {
      return <span className="poster-badge badge-sold-out-card">Sold Out</span>;
    }
    if (availability.badge === 'ALMOST_SOLD_OUT' && availability.availableSeats > 0) {
      return (
        <span className="poster-badge badge-almost-sold">
          ⚡ Only {availability.availableSeats} left!
        </span>
      );
    }
    if (availability.badge === 'FILLING_FAST') {
      return <span className="poster-badge badge-filling">🔥 Filling Fast</span>;
    }
    return null;
  };

  const renderCategoryIcon = (type?: EventType) => {
    switch (type) {
      case EventType.MOVIE:
        return <FilmIcon size={28} color="#FFFFFF" />;
      case EventType.CONCERT:
        return <MusicIcon size={28} color="#FFFFFF" />;
      case EventType.THEATRE:
        return <TheatreIcon size={28} color="#FFFFFF" />;
      case EventType.SPORTS:
        return <TrophyIcon size={28} color="#FFFFFF" />;
      default:
        return <FilmIcon size={28} color="#FFFFFF" />;
    }
  };

  return (
    <div
      className={`event-poster-card ${isPast ? 'is-past-event' : ''}`}
      onClick={() => onSelectShow(show.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectShow(show.id);
        }
      }}
    >
      <div className="poster-media-container">
        {event?.posterUrl && !imgError ? (
          <img
            src={event.posterUrl}
            alt={event.title}
            className="poster-image"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className={`poster-fallback-placeholder cat-bg-${event?.type.toLowerCase() || 'movie'}`}>
            <div className="fallback-icon-frame">{renderCategoryIcon(event?.type)}</div>
            <span className="fallback-category-title">{event?.type}</span>
          </div>
        )}

        <div className="poster-badges-overlay">
          <div className="poster-badge-slot">{renderBadge()}</div>
          <button
            type="button"
            className={`poster-wishlist-btn ${wishlisted ? 'is-active' : ''} ${heartAnimating ? 'pulse-heart' : ''}`}
            onClick={handleHeartClick}
            title={wishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
            aria-label="Wishlist"
          >
            <HeartIcon size={16} color={wishlisted ? '#E4292A' : '#FFFFFF'} filled={wishlisted} />
          </button>
        </div>
      </div>

      <div className="poster-info-body">
        <div className="poster-category-and-dist-row">
          <span className={`poster-cat-pill cat-${event?.type.toLowerCase()}`}>
            {event?.type}
          </span>
          {distanceKm !== undefined && (
            <span className="poster-distance-chip">
              <MapPinIcon size={10} /> {distanceKm} km away
            </span>
          )}
        </div>

        <h3 className="poster-event-title" title={event?.title}>
          {event?.title}
        </h3>

        <p className="poster-venue-text" title={`${show.venue?.name} • ${show.venue?.city}`}>
          <MapPinIcon size={12} className="meta-inline-icon" /> {show.venue?.name} • {show.venue?.city}
        </p>

        <div className="poster-datetime-text">
          <CalendarIcon size={12} className="meta-inline-icon" />{' '}
          {isPast ? 'Concluded on ' : ''}
          {new Date(show.startTime).toLocaleDateString([], {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: isPast ? 'numeric' : undefined
          })}
        </div>

        <div className="poster-card-footer">
          <div className="poster-pricing-col">
            <span className="price-label">{isPast ? 'From' : 'Starting at'}</span>
            <span className="price-value">
              {lowestPrice > 0 ? `₹${lowestPrice.toLocaleString('en-IN')}` : 'Free'}
            </span>
          </div>

          <button
            type="button"
            className={`button button-sm poster-book-btn ${isPast ? 'button-outline' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectShow(show.id);
            }}
          >
            {isPast ? 'View Archive' : 'Book Now'}
          </button>
        </div>
      </div>
    </div>
  );
};
