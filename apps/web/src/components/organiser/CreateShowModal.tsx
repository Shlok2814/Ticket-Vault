import React, { useState, useEffect } from 'react';
import { EventDto, VenueDto, ShowDto, SeatCategory } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface CreateShowModalProps {
  isOpen: boolean;
  events: EventDto[];
  venues: VenueDto[];
  initialEventId?: string;
  onClose: () => void;
  onSuccess: (show: ShowDto) => void;
}

export const CreateShowModal: React.FC<CreateShowModalProps> = ({
  isOpen,
  events,
  venues,
  initialEventId,
  onClose,
  onSuccess
}) => {
  const [eventId, setEventId] = useState<string>(initialEventId || (events[0]?.id || ''));
  const [venueId, setVenueId] = useState<string>(venues[0]?.id || '');
  const [seatLayoutId, setSeatLayoutId] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('');
  const [holdTtlMinutes, setHoldTtlMinutes] = useState<number>(10);

  const [premiumPrice, setPremiumPrice] = useState<number>(999);
  const [standardPrice, setStandardPrice] = useState<number>(499);
  const [economyPrice, setEconomyPrice] = useState<number>(249);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialEventId) {
      setEventId(initialEventId);
    } else if (events.length > 0 && !eventId) {
      setEventId(events[0].id);
    }
  }, [initialEventId, events, eventId]);

  useEffect(() => {
    if (venues.length > 0 && !venueId) {
      setVenueId(venues[0].id);
    }
  }, [venues, venueId]);

  const selectedVenue = venues.find((v) => v.id === venueId);

  useEffect(() => {
    if (selectedVenue && selectedVenue.seatLayouts && selectedVenue.seatLayouts.length > 0) {
      setSeatLayoutId(selectedVenue.seatLayouts[0].id);
    } else {
      setSeatLayoutId('');
    }
  }, [selectedVenue]);

  useEffect(() => {
    const defaultDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    defaultDate.setMinutes(0, 0, 0);
    const tzOffset = defaultDate.getTimezoneOffset() * 60000;
    const localIso = new Date(defaultDate.getTime() - tzOffset).toISOString().slice(0, 16);
    setStartTime(localIso);
  }, []);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    if (!seatLayoutId) {
      setErrorMessage('Selected venue does not have any seat layouts configured.');
      setLoading(false);
      return;
    }

    const payload = {
      eventId,
      venueId,
      seatLayoutId,
      startTime: new Date(startTime).toISOString(),
      holdTtlMinutes,
      categoryPricings: [
        { category: SeatCategory.PREMIUM, price: premiumPrice },
        { category: SeatCategory.STANDARD, price: standardPrice },
        { category: SeatCategory.ECONOMY, price: economyPrice }
      ]
    };

    const res = await apiClient<ShowDto>('/api/shows', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (res.success) {
      onSuccess(res.data);
      onClose();
    } else {
      setErrorMessage(res.error.message);
    }

    setLoading(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Schedule Show & Define Pricing</h2>
            <p className="modal-subtitle">Attach an event to a venue seat layout with category pricing and hold TTL</p>
          </div>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label>Event</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="select-field"
              required
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title} ({e.type})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Venue</label>
              <select
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="select-field"
                required
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field" style={{ flex: 1 }}>
              <label>Seat Layout</label>
              <select
                value={seatLayoutId}
                onChange={(e) => setSeatLayoutId(e.target.value)}
                className="select-field"
                required
              >
                {selectedVenue?.seatLayouts?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.totalCapacity} seats)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-field" style={{ flex: 2 }}>
              <label>Show Date & Time</label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>

            <div className="form-field" style={{ flex: 1 }}>
              <label>Hold TTL (Minutes)</label>
              <input
                type="number"
                min={1}
                max={60}
                required
                value={holdTtlMinutes}
                onChange={(e) => setHoldTtlMinutes(parseInt(e.target.value) || 10)}
              />
            </div>
          </div>

          <div className="form-field">
            <label>Per-Category Ticket Pricing (INR — ₹)</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-premium)', fontWeight: 700 }}>
                  💎 Premium (₹)
                </span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={premiumPrice}
                  onChange={(e) => setPremiumPrice(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-standard)', fontWeight: 700 }}>
                  🔷 Standard (₹)
                </span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={standardPrice}
                  onChange={(e) => setStandardPrice(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-economy)', fontWeight: 700 }}>
                  🟢 Economy (₹)
                </span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={economyPrice}
                  onChange={(e) => setEconomyPrice(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          <button type="submit" className="button button-full" disabled={loading || !seatLayoutId}>
            {loading ? 'Creating Show...' : 'Schedule & Open Show'}
          </button>
        </form>
      </div>
    </div>
  );
};
