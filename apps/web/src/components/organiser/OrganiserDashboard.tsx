import React, { useState, useEffect } from 'react';
import { EventDto, ShowDto, VenueDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { CreateEventModal } from './CreateEventModal';
import { CreateShowModal } from './CreateShowModal';
import { ShowAnalyticsModal } from './ShowAnalyticsModal';

export const OrganiserDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'shows' | 'events'>('shows');
  const [events, setEvents] = useState<EventDto[]>([]);
  const [shows, setShows] = useState<ShowDto[]>([]);
  const [venues, setVenues] = useState<VenueDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [createShowOpen, setCreateShowOpen] = useState(false);
  const [selectedEventForShow, setSelectedEventForShow] = useState<string | undefined>(undefined);
  const [analyticsShowId, setAnalyticsShowId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const [eventsRes, showsRes, venuesRes] = await Promise.all([
      apiClient<EventDto[]>('/api/events'),
      apiClient<ShowDto[]>('/api/shows?myOnly=true'),
      apiClient<VenueDto[]>('/api/venues')
    ]);

    if (eventsRes.success) setEvents(eventsRes.data);
    if (showsRes.success) setShows(showsRes.data);
    if (venuesRes.success) setVenues(venuesRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCancelShow = async (showId: string) => {
    if (!window.confirm('Are you sure you want to cancel this show?')) return;
    const res = await apiClient(`/api/shows/${showId}/cancel`, {
      method: 'POST'
    });

    if (res.success) {
      setFeedback({ type: 'success', message: 'Show cancelled successfully.' });
      fetchData();
    } else {
      setFeedback({ type: 'error', message: res.error.message });
    }
  };

  const handleOpenScheduleForEvent = (eventId: string) => {
    setSelectedEventForShow(eventId);
    setCreateShowOpen(true);
  };

  return (
    <div className="organiser-dashboard card">
      <div className="organiser-header">
        <div>
          <h2 className="card-title">Organiser Production Studio</h2>
          <p className="stat-label">Manage your live entertainment events, scheduled shows, category pricing, and real-time revenue analytics</p>
        </div>

        <div className="organiser-header-actions">
          <button className="button button-outline" onClick={() => setCreateEventOpen(true)}>
            + Create Event
          </button>
          <button
            className="button"
            onClick={() => {
              setSelectedEventForShow(undefined);
              setCreateShowOpen(true);
            }}
            disabled={events.length === 0}
          >
            + Schedule Show
          </button>
        </div>
      </div>

      {feedback && (
        <div className={feedback.type === 'success' ? 'success-banner' : 'error-banner'}>
          {feedback.message}
        </div>
      )}

      <div className="admin-navigation-tabs">
        <button
          className={`admin-tab-btn ${activeTab === 'shows' ? 'active' : ''}`}
          onClick={() => setActiveTab('shows')}
        >
          🎭 Scheduled Shows ({shows.length})
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'events' ? 'active' : ''}`}
          onClick={() => setActiveTab('events')}
        >
          🎬 Events Catalog ({events.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading studio inventory...</div>
      ) : activeTab === 'shows' ? (
        shows.length === 0 ? (
          <div className="empty-state">
            No shows scheduled yet. Click "+ Schedule Show" to link an event to a venue and define pricing tiers.
          </div>
        ) : (
          <div className="shows-grid">
            {shows.map((show) => (
              <div key={show.id} className={`show-card card ${show.isCancelled ? 'is-cancelled' : ''}`}>
                <div className="show-card-top">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span className={`cat-pill cat-${show.event?.type === 'CONCERT' ? 'premium' : 'standard'}`}>
                        {show.event?.type}
                      </span>
                      {show.isCancelled ? (
                        <span className="badge-cancelled">CANCELLED</span>
                      ) : (
                        <span className="badge-live">ACTIVE</span>
                      )}
                    </div>
                    <h3 className="show-title">{show.event?.title}</h3>
                    <p className="show-venue-info">
                      📍 {show.venue?.name} • {new Date(show.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                </div>

                <div className="show-pricing-chips">
                  {show.categoryPricings?.map((cp) => (
                    <span key={cp.category} className="pricing-chip">
                      {cp.category}: ₹{cp.price.toFixed(2)}
                    </span>
                  ))}
                  <span className="ttl-chip">Hold: {show.holdTtlMinutes}m</span>
                </div>

                <div className="show-card-actions">
                  <button
                    className="button button-sm"
                    onClick={() => setAnalyticsShowId(show.id)}
                  >
                    📊 Revenue & Advisories
                  </button>

                  {!show.isCancelled && (
                    <button
                      className="button button-danger button-sm"
                      onClick={() => handleCancelShow(show.id)}
                    >
                      Cancel Show
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : events.length === 0 ? (
        <div className="empty-state">
          No events created yet. Click "+ Create Event" to add your first movie or concert.
        </div>
      ) : (
        <div className="events-grid">
          {events.map((evt) => (
            <div key={evt.id} className="event-card card">
              {evt.posterUrl && (
                <div className="event-poster-wrap">
                  <img src={evt.posterUrl} alt={evt.title} className="event-poster" />
                </div>
              )}
              <div className="event-details">
                <span className={`cat-pill cat-${evt.type === 'CONCERT' ? 'premium' : 'standard'}`}>{evt.type}</span>
                <h3 className="event-title">{evt.title}</h3>
                <p className="event-desc">{evt.description}</p>
                <div className="event-footer">
                  <span className="event-duration">⏱️ {evt.durationMin} mins</span>
                  <button
                    className="button button-outline button-sm"
                    onClick={() => handleOpenScheduleForEvent(evt.id)}
                  >
                    + Schedule Show
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateEventModal
        isOpen={createEventOpen}
        onClose={() => setCreateEventOpen(false)}
        onSuccess={() => {
          setFeedback({ type: 'success', message: 'Event published successfully.' });
          fetchData();
        }}
      />

      <CreateShowModal
        isOpen={createShowOpen}
        events={events}
        venues={venues}
        initialEventId={selectedEventForShow}
        onClose={() => setCreateShowOpen(false)}
        onSuccess={() => {
          setFeedback({ type: 'success', message: 'Show scheduled successfully.' });
          fetchData();
        }}
      />

      <ShowAnalyticsModal
        isOpen={!!analyticsShowId}
        showId={analyticsShowId}
        onClose={() => setAnalyticsShowId(null)}
      />
    </div>
  );
};
