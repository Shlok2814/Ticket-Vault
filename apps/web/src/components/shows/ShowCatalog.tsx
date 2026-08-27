import React, { useState, useEffect, useMemo } from 'react';
import {
  ShowDto,
  EventType,
  ShowAvailabilityDto,
  WishlistItemDto,
  CITY_CENTROIDS,
  calculateHaversineDistanceKm
} from '@ticket-booking/shared';
import { apiClient, getStoredTokens, warmupBackend } from '../../services/api-client';
import { SkeletonCard } from '../common/Skeleton';
import { HeroCarousel } from './HeroCarousel';
import { EventPosterCard } from './EventPosterCard';
import { HorizontalScrollRow } from '../common/HorizontalScrollRow';
import { useUserLocation } from '../../hooks/useUserLocation';
import { getResilientSeedShows, getResilientAvailabilityMap } from '../../services/catalog-fallback';
import { ensureEvergreenShows } from '../../utils/evergreen-schedule';
import {
  SparklesIcon,
  FilmIcon,
  MusicIcon,
  TheatreIcon,
  TrophyIcon,
  MapPinIcon
} from '../common/Icons';


interface ShowCatalogProps {
  onSelectEvent: (eventId: string) => void;
  selectedCity?: string;
  searchQuery?: string;
}

interface ShowWithDistance extends ShowDto {
  distanceKm?: number;
}

const defaultResilientShows = getResilientSeedShows();
const defaultResilientAvail = getResilientAvailabilityMap(defaultResilientShows);

let cachedShowsMem: ShowDto[] = defaultResilientShows;
let cachedAvailMem: Record<string, ShowAvailabilityDto> = defaultResilientAvail;

export const ShowCatalog: React.FC<ShowCatalogProps> = ({
  onSelectEvent,
  selectedCity = 'ALL',
  searchQuery = ''
}) => {
  const [shows, setShows] = useState<ShowDto[]>(() => {
    if (cachedShowsMem && cachedShowsMem.length > 0) return cachedShowsMem;
    try {
      const stored = sessionStorage.getItem('tv_catalog_shows');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          cachedShowsMem = parsed;
          return parsed;
        }
      }
    } catch {}
    return defaultResilientShows;
  });

  const [availabilityMap, setAvailabilityMap] = useState<Record<string, ShowAvailabilityDto>>(() => {
    if (cachedAvailMem && Object.keys(cachedAvailMem).length > 0) return cachedAvailMem;
    try {
      const stored = sessionStorage.getItem('tv_catalog_avail');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && Object.keys(parsed).length > 0) {
          cachedAvailMem = parsed;
          return parsed;
        }
      }
    } catch {}
    return defaultResilientAvail;
  });

  const [wishlistEventIds, setWishlistEventIds] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<'ALL' | EventType>('ALL');
  const [timelineFilter, setTimelineFilter] = useState<'ALL' | 'UPCOMING' | 'PAST'>('ALL');
  const [loading, setLoading] = useState<boolean>(false);

  const { location } = useUserLocation();

  const fetchCatalogData = async () => {
    try {
      warmupBackend();
      const [showsRes, availRes] = await Promise.all([
        apiClient<ShowDto[]>('/api/shows'),
        apiClient<Record<string, ShowAvailabilityDto>>('/api/shows-availability')
      ]);

      if (showsRes.success && showsRes.data && showsRes.data.length > 0) {
        const valid = showsRes.data.filter((s) => !s.isCancelled);
        if (valid.length > 0) {
          const evergreenList = ensureEvergreenShows(valid);
          setShows(evergreenList);
          cachedShowsMem = evergreenList;
          try {
            sessionStorage.setItem('tv_catalog_shows', JSON.stringify(evergreenList));
          } catch {}
        }
      }

      if (availRes.success && availRes.data && Object.keys(availRes.data).length > 0) {
        setAvailabilityMap(availRes.data);
        cachedAvailMem = availRes.data;
        try {
          sessionStorage.setItem('tv_catalog_avail', JSON.stringify(availRes.data));
        } catch {}
      }

      const tokens = getStoredTokens();
      if (tokens?.accessToken) {
        const wishRes = await apiClient<WishlistItemDto[]>('/api/wishlist/my-items');
        if (wishRes.success && wishRes.data) {
          setWishlistEventIds(new Set(wishRes.data.map((w) => w.eventId)));
        }
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalogData();
  }, []);


  const handleWishlistToggle = (eventId: string, state: boolean) => {
    setWishlistEventIds((prev) => {
      const next = new Set(prev);
      if (state) next.add(eventId);
      else next.delete(eventId);
      return next;
    });
  };

  const effectiveShows = useMemo(() => {
    if (shows && shows.length > 0) return shows;
    return defaultResilientShows;
  }, [shows]);

  const uniqueEventShows = useMemo(() => {
    const map = new Map<string, ShowDto>();
    effectiveShows.forEach((s) => {
      if (!map.has(s.eventId)) {
        map.set(s.eventId, s);
      }
    });
    const list = Array.from(map.values());
    if (list.length === 0) return defaultResilientShows;
    return list;
  }, [effectiveShows]);

  const { filteredShows, isDistanceFallback } = useMemo(() => {
    let base = uniqueEventShows;

    if (filterType !== 'ALL') {
      base = base.filter((s) => s.event?.type === filterType);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      base = base.filter((s) => {
        const titleMatch = s.event?.title.toLowerCase().includes(q);
        const venueMatch = s.venue?.name.toLowerCase().includes(q);
        const cityMatch = s.venue?.city.toLowerCase().includes(q);
        const typeMatch = s.event?.type.toLowerCase().includes(q);
        return titleMatch || venueMatch || cityMatch || typeMatch;
      });
    }

    if (selectedCity === 'ALL') {
      return {
        filteredShows: base as ShowWithDistance[],
        isDistanceFallback: false
      };
    }

    const cityMatches = base.filter(
      (s) => s.venue?.city.toLowerCase() === selectedCity.toLowerCase()
    );

    if (cityMatches.length > 0) {
      return {
        filteredShows: cityMatches as ShowWithDistance[],
        isDistanceFallback: false
      };
    }

    let originLat = 19.0760;
    let originLng = 72.8777;

    if (location.lat && location.lng) {
      originLat = location.lat;
      originLng = location.lng;
    } else if (CITY_CENTROIDS[selectedCity]) {
      originLat = CITY_CENTROIDS[selectedCity].lat;
      originLng = CITY_CENTROIDS[selectedCity].lng;
    }

    const showsWithDistances: ShowWithDistance[] = base.map((s) => {
      let destLat = s.venue?.latitude;
      let destLng = s.venue?.longitude;

      if (!destLat || !destLng) {
        const centroid = s.venue?.city ? CITY_CENTROIDS[s.venue.city] : null;
        if (centroid) {
          destLat = centroid.lat;
          destLng = centroid.lng;
        }
      }

      let distanceKm: number | undefined;
      if (destLat && destLng) {
        distanceKm = calculateHaversineDistanceKm(originLat, originLng, destLat, destLng);
      }

      return {
        ...s,
        distanceKm
      };
    });

    showsWithDistances.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));

    return {
      filteredShows: showsWithDistances,
      isDistanceFallback: true
    };
  }, [uniqueEventShows, filterType, searchQuery, selectedCity, location]);

  const nowTime = Date.now();

  const { upcomingShows, pastShows } = useMemo(() => {
    const upcoming: ShowWithDistance[] = [];
    const past: ShowWithDistance[] = [];

    filteredShows.forEach((s) => {
      const showTime = new Date(s.startTime).getTime();
      if (showTime < nowTime) {
        past.push(s);
      } else {
        upcoming.push(s);
      }
    });

    if (upcoming.length === 0 && past.length === 0 && !searchQuery.trim() && selectedCity === 'ALL' && filterType === 'ALL') {
      return {
        upcomingShows: defaultResilientShows.filter((s) => new Date(s.startTime).getTime() >= nowTime) as ShowWithDistance[],
        pastShows: defaultResilientShows.filter((s) => new Date(s.startTime).getTime() < nowTime) as ShowWithDistance[]
      };
    }

    return { upcomingShows: upcoming, pastShows: past };
  }, [filteredShows, nowTime, searchQuery, selectedCity, filterType]);

  const trendingShows = (upcomingShows.length > 0 ? upcomingShows : filteredShows).slice(0, 5);
  const recommendedShows = [...(upcomingShows.length > 0 ? upcomingShows : filteredShows)].reverse().slice(0, 5);
  const heroShows = upcomingShows.length > 0 ? upcomingShows : (filteredShows.length > 0 ? filteredShows : defaultResilientShows);

  return (
    <div className="consumer-homepage">
      {heroShows.length > 0 && !searchQuery && selectedCity === 'ALL' && filterType === 'ALL' && timelineFilter !== 'PAST' && (
        <HeroCarousel
          shows={heroShows}
          onSelectShow={(showId) => {
            const found = effectiveShows.find((s) => s.id === showId) || defaultResilientShows.find((s) => s.id === showId);
            if (found) {
              onSelectEvent(found.eventId);
            }
          }}
        />
      )}


      <div className="category-pills-bar">
        <div className="category-pills-scroll">
          <button
            type="button"
            className={`cat-filter-pill ${filterType === 'ALL' ? 'active' : ''}`}
            onClick={() => setFilterType('ALL')}
          >
            <SparklesIcon size={15} />
            <span>All Experiences</span>
          </button>
          <button
            type="button"
            className={`cat-filter-pill ${filterType === EventType.MOVIE ? 'active' : ''}`}
            onClick={() => setFilterType(EventType.MOVIE)}
          >
            <FilmIcon size={15} />
            <span>Movies</span>
          </button>
          <button
            type="button"
            className={`cat-filter-pill ${filterType === EventType.CONCERT ? 'active' : ''}`}
            onClick={() => setFilterType(EventType.CONCERT)}
          >
            <MusicIcon size={15} />
            <span>Concerts</span>
          </button>
          <button
            type="button"
            className={`cat-filter-pill ${filterType === EventType.THEATRE ? 'active' : ''}`}
            onClick={() => setFilterType(EventType.THEATRE)}
          >
            <TheatreIcon size={15} />
            <span>Theatre & Musicals</span>
          </button>
          <button
            type="button"
            className={`cat-filter-pill ${filterType === EventType.SPORTS ? 'active' : ''}`}
            onClick={() => setFilterType(EventType.SPORTS)}
          >
            <TrophyIcon size={15} />
            <span>Live Sports</span>
          </button>
        </div>
      </div>

      <div className="timeline-toggle-wrapper">
        <div className="timeline-tabs-pills">
          <button
            type="button"
            className={`timeline-tab-btn ${timelineFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setTimelineFilter('ALL')}
          >
            <span>✨ All Experiences</span>
            <span className="timeline-count-chip">{filteredShows.length}</span>
          </button>
          <button
            type="button"
            className={`timeline-tab-btn ${timelineFilter === 'UPCOMING' ? 'active' : ''}`}
            onClick={() => setTimelineFilter('UPCOMING')}
          >
            <span>⚡ Live & Upcoming</span>
            <span className="timeline-count-chip">{upcomingShows.length}</span>
          </button>
          <button
            type="button"
            className={`timeline-tab-btn ${timelineFilter === 'PAST' ? 'active' : ''}`}
            onClick={() => setTimelineFilter('PAST')}
          >
            <span>📼 Past Events</span>
            <span className="timeline-count-chip">{pastShows.length}</span>
          </button>
        </div>
      </div>

      {isDistanceFallback && (
        <div className="city-fallback-banner">
          <div className="fallback-badge">
            <MapPinIcon size={12} /> Nearest Experiences
          </div>
          <div className="fallback-body">
            <strong>No active shows in {selectedCity} right now</strong>
            <p>Showing the closest upcoming experiences across India, sorted by distance from you.</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="shows-catalog-grid" style={{ marginTop: '2rem' }}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : filteredShows.length === 0 ? (
        <div className="empty-state card" style={{ marginTop: '2rem', textAlign: 'center', padding: '3rem 1.5rem' }}>
          <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.75rem' }}>🔍</span>
          <h3 className="section-subtitle">No events found matching your filters</h3>
          <p className="stat-label" style={{ marginTop: '0.25rem' }}>
            Try selecting "All Cities" or changing your category filter.
          </p>
        </div>
      ) : (
        <>
          {timelineFilter !== 'PAST' && !searchQuery && filterType === 'ALL' && selectedCity === 'ALL' && (
            <>
              {trendingShows.length > 0 && (
                <section className="catalog-row-section">
                  <div className="row-section-header">
                    <div>
                      <h2 className="section-title">Trending This Week</h2>
                      <p className="stat-label">Most popular events filling up fastest across India</p>
                    </div>
                  </div>

                  <HorizontalScrollRow className="horizontal-poster-scroll" scrollStep={500}>
                    {trendingShows.map((show) => (
                      <EventPosterCard
                        key={show.id}
                        show={show}
                        availability={availabilityMap[show.id]}
                        isWishlisted={wishlistEventIds.has(show.eventId)}
                        onWishlistToggle={handleWishlistToggle}
                        onSelectShow={() => onSelectEvent(show.eventId)}
                      />
                    ))}
                  </HorizontalScrollRow>
                </section>
              )}

              {recommendedShows.length > 0 && (
                <section className="catalog-row-section">
                  <div className="row-section-header">
                    <div>
                      <h2 className="section-title">Recommended For You</h2>
                      <p className="stat-label">Handpicked premier shows with Dolby Atmos & 4K Laser setups</p>
                    </div>
                  </div>

                  <HorizontalScrollRow className="horizontal-poster-scroll" scrollStep={500}>
                    {recommendedShows.map((show) => (
                      <EventPosterCard
                        key={show.id}
                        show={show}
                        availability={availabilityMap[show.id]}
                        isWishlisted={wishlistEventIds.has(show.eventId)}
                        onWishlistToggle={handleWishlistToggle}
                        onSelectShow={() => onSelectEvent(show.eventId)}
                      />
                    ))}
                  </HorizontalScrollRow>
                </section>
              )}
            </>
          )}

          {timelineFilter !== 'PAST' && upcomingShows.length > 0 && (
            <section className="catalog-grid-section">
              <div className="row-section-header">
                <div>
                  <h2 className="section-title">
                    {isDistanceFallback
                      ? `Closest Events to ${selectedCity}`
                      : selectedCity !== 'ALL'
                      ? `Live & Upcoming Events in ${selectedCity}`
                      : filterType !== 'ALL'
                      ? `${filterType.charAt(0) + filterType.slice(1).toLowerCase()} Experiences`
                      : 'Live & Upcoming Experiences'}
                  </h2>
                  <p className="stat-label">
                    {upcomingShows.length} event{upcomingShows.length === 1 ? '' : 's'} available for instant booking
                  </p>
                </div>
              </div>

              <div className="poster-cards-responsive-grid">
                {upcomingShows.map((show) => (
                  <EventPosterCard
                    key={show.id}
                    show={show}
                    availability={availabilityMap[show.id]}
                    isWishlisted={wishlistEventIds.has(show.eventId)}
                    distanceKm={show.distanceKm}
                    onWishlistToggle={handleWishlistToggle}
                    onSelectShow={() => onSelectEvent(show.eventId)}
                  />
                ))}
              </div>
            </section>
          )}

          {(timelineFilter === 'ALL' || timelineFilter === 'PAST') && pastShows.length > 0 && (
            <section className="catalog-row-section past-events-section">
              <div className="row-section-header">
                <div>
                  <div className="past-events-badge">
                    <span>📼 Concluded Archive</span>
                    <span className="past-badge-count">{pastShows.length} Past Events</span>
                  </div>
                  <h2 className="section-title">Past Events</h2>
                  <p className="stat-label">
                    Relive iconic sold-out arena tours, film premieres, and championship matches
                  </p>
                </div>
              </div>

              <div className="poster-cards-responsive-grid">
                {pastShows.map((show) => (
                  <EventPosterCard
                    key={show.id}
                    show={show}
                    isPast={true}
                    isWishlisted={wishlistEventIds.has(show.eventId)}
                    distanceKm={show.distanceKm}
                    onWishlistToggle={handleWishlistToggle}
                    onSelectShow={() => onSelectEvent(show.eventId)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
