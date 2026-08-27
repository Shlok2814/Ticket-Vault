import React from 'react';
import { ShowDto } from '@ticket-booking/shared';
import { getSafePosterUrl } from '../../utils/poster-images';

interface EventHeroBannerProps {
  featuredShow: ShowDto | null;
  onSelectShow: (showId: string) => void;
}

export const EventHeroBanner: React.FC<EventHeroBannerProps> = ({ featuredShow, onSelectShow }) => {
  if (!featuredShow || !featuredShow.event) return null;

  const event = featuredShow.event;
  const lowestPrice = featuredShow.categoryPricings && featuredShow.categoryPricings.length > 0
    ? Math.min(...featuredShow.categoryPricings.map((p) => p.price))
    : 0;

  const posterSrc = getSafePosterUrl(event.posterUrl, event.type, event.title);

  return (
    <div className="hero-spotlight-card">
      <div className="hero-backdrop-glow" />
      <div
        className="hero-backdrop-img"
        style={{ backgroundImage: `url("${posterSrc}")` }}
      />
      <div className="hero-gradient-overlay" />


      <div className="hero-content">
        <div className="hero-badges-row">
          <span className="hero-spotlight-pill">⭐ FEATURED PREMIERE</span>
          <span className={`hero-type-pill cat-${event.type.toLowerCase()}`}>
            {event.type}
          </span>
          <span className="hero-spec-tag">DOLBY ATMOS 7.1</span>
          <span className="hero-spec-tag">4K LASER</span>
        </div>

        <h1 className="hero-title">{event.title}</h1>

        <p className="hero-description">{event.description}</p>

        <div className="hero-meta-row">
          <div className="hero-meta-item">
            <span className="meta-icon">📍</span>
            <span>{featuredShow.venue?.name} • {featuredShow.venue?.city}</span>
          </div>
          <div className="hero-meta-item">
            <span className="meta-icon">🗓️</span>
            <span>
              {new Date(featuredShow.startTime).toLocaleDateString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              })}{' '}
              at{' '}
              {new Date(featuredShow.startTime).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
          <div className="hero-meta-item">
            <span className="meta-icon">⏱️</span>
            <span>{event.durationMin} mins</span>
          </div>
        </div>

        <div className="hero-actions-row">
          <button
            className="hero-primary-btn button"
            onClick={() => onSelectShow(featuredShow.id)}
          >
            <span>Select Your Seats</span>
            <span className="hero-price-pill">From ₹{lowestPrice.toFixed(2)}</span>
            <span>→</span>
          </button>
        </div>
      </div>
    </div>
  );
};
