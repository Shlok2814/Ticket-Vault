import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ShowDto } from '@ticket-booking/shared';
import { AcidSquares } from '../common/AcidSquares';
import { MapPinIcon, CalendarIcon } from '../common/Icons';
import { getSafePosterUrl, getFallbackPosterForTitle } from '../../utils/poster-images';

interface HeroCarouselProps {
  shows: ShowDto[];
  onSelectShow: (showId: string) => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ shows, onSelectShow }) => {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [tilt, setTilt] = useState<{ rotateX: number; rotateY: number }>({ rotateX: 0, rotateY: 0 });
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  const featuredShows = shows.slice(0, 5);

  const startAutoPlay = useCallback(() => {
    if (featuredShows.length <= 1) return;
    if (timerRef.current) clearInterval(timerRef.current);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredShows.length);
    }, 5500);
  }, [featuredShows.length]);

  const pauseAutoPlay = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const pauseThenResumeAutoPlay = useCallback(() => {
    pauseAutoPlay();
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      startAutoPlay();
    }, 4000);
  }, [pauseAutoPlay, startAutoPlay]);

  useEffect(() => {
    startAutoPlay();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [startAutoPlay]);

  useEffect(() => {
    if (featuredShows.length <= 1) return;

    const nextIndex = (currentIndex + 1) % featuredShows.length;
    const prevIndex = (currentIndex - 1 + featuredShows.length) % featuredShows.length;

    const nextUrl = featuredShows[nextIndex]?.event?.posterUrl;
    const prevUrl = featuredShows[prevIndex]?.event?.posterUrl;

    if (nextUrl && nextUrl.startsWith('http')) {
      const imgNext = new Image();
      imgNext.src = nextUrl;
    }
    if (prevUrl && prevUrl.startsWith('http')) {
      const imgPrev = new Image();
      imgPrev.src = prevUrl;
    }
  }, [currentIndex, featuredShows]);

  if (featuredShows.length === 0) return null;

  const currentShow = featuredShows[currentIndex] || featuredShows[0];
  const event = currentShow.event;

  const lowestPrice = currentShow.categoryPricings && currentShow.categoryPricings.length > 0
    ? Math.min(...currentShow.categoryPricings.map((p) => p.price))
    : 0;

  const isImgError = imgErrorMap[currentShow.id];
  const currentPosterUrl = isImgError
    ? getFallbackPosterForTitle(event?.title, event?.type)
    : getSafePosterUrl(event?.posterUrl, event?.type, event?.title);

  const handleImageError = () => {
    setImgErrorMap((prev) => ({ ...prev, [currentShow.id]: true }));
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + featuredShows.length) % featuredShows.length);
    pauseThenResumeAutoPlay();
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % featuredShows.length);
    pauseThenResumeAutoPlay();
  };

  const handleDotClick = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(idx);
    pauseThenResumeAutoPlay();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPercent = (x / rect.width) - 0.5;
    const yPercent = (y / rect.height) - 0.5;
    setTilt({
      rotateY: xPercent * 18,
      rotateX: -yPercent * 18
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
    startAutoPlay();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
    touchEndXRef.current = null;
    pauseAutoPlay();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartXRef.current !== null && touchEndXRef.current !== null) {
      const diff = touchStartXRef.current - touchEndXRef.current;
      const minSwipeDistance = 45;

      if (diff > minSwipeDistance) {
        handleNext();
      } else if (diff < -minSwipeDistance) {
        handlePrev();
      } else {
        pauseThenResumeAutoPlay();
      }
    } else {
      pauseThenResumeAutoPlay();
    }

    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  return (
    <div
      className="hero-carousel-container"
      onMouseEnter={pauseAutoPlay}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="hero-3d-canvas-backdrop">
        <AcidSquares
          color1="#E4292A"
          color2="#8B0000"
          color3="#FFFFFF"
          detail="low"
          speed={0.4}
          waveDepth={0.6}
          zoom={1.2}
          density={6.0}
          glow={1.1}
          exposure={2400}
          spread={0.3}
          mouseInteraction={true}
          mouseStrength={0.1}
          mouseRadius={0.35}
          grain={false}
        />
      </div>

      <div className="hero-carousel-slide">
        <div
          className="hero-carousel-backdrop"
          style={{
            backgroundImage: `url("${currentPosterUrl}")`
          }}
        />
        <div className="hero-carousel-overlay" />

        <div className="hero-carousel-content">
          <div className="hero-badges-row">
            <span className="hero-spotlight-pill">⭐ FEATURED PREMIERE</span>
            <span className={`hero-type-pill cat-${event?.type.toLowerCase()}`}>
              {event?.type}
            </span>
            <span className="hero-spec-tag">DOLBY ATMOS 7.1</span>
            <span className="hero-spec-tag">4K LASER</span>
          </div>

          <h1 className="hero-carousel-title">{event?.title}</h1>
          <p className="hero-carousel-desc">{event?.description}</p>

          <div className="hero-meta-row">
            <div className="hero-meta-item">
              <MapPinIcon size={14} className="meta-inline-icon" />
              <span>{currentShow.venue?.name} • {currentShow.venue?.city}</span>
            </div>
            <div className="hero-meta-item">
              <CalendarIcon size={14} className="meta-inline-icon" />
              <span>
                {new Date(currentShow.startTime).toLocaleDateString([], {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric'
                })}{' '}
                at{' '}
                {new Date(currentShow.startTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
            <div className="hero-meta-item">
              <span>⏱️</span>
              <span>{event?.durationMin} mins</span>
            </div>
          </div>

          <div className="hero-carousel-cta-row">
            <button
              type="button"
              className="button hero-primary-btn"
              onClick={() => onSelectShow(currentShow.id)}
            >
              <span>Book Tickets</span>
              <span className="hero-price-pill">From ₹{lowestPrice.toFixed(2)}</span>
              <span>→</span>
            </button>
          </div>
        </div>

        <div className="hero-3d-showcase-container">
          <div
            className="hero-3d-card-stage"
            style={{
              transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
            }}
            onClick={() => onSelectShow(currentShow.id)}
          >
            <div className="hero-3d-card-inner">
              <img
                src={currentPosterUrl}
                alt={event?.title || 'Featured show'}
                className="hero-3d-card-image"
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
                onError={handleImageError}
              />
              <div className="hero-3d-card-gloss" />
              <div className="hero-3d-card-badge-rating">⭐ 4.9/5</div>
              <div className="hero-3d-card-badge-cta">RESERVE SEATS →</div>
            </div>

            <div className="hero-3d-card-glow-shadow" />
          </div>
        </div>


        {featuredShows.length > 1 && (
          <>
            <button
              type="button"
              className="carousel-arrow-btn prev-arrow"
              onClick={(e) => handlePrev(e)}
              aria-label="Previous featured show"
            >
              ‹
            </button>
            <button
              type="button"
              className="carousel-arrow-btn next-arrow"
              onClick={(e) => handleNext(e)}
              aria-label="Next featured show"
            >
              ›
            </button>

            <div className="carousel-dots-row">
              {featuredShows.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className={`carousel-dot ${idx === currentIndex ? 'active' : ''}`}
                  onClick={(e) => handleDotClick(idx, e)}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
