import React, { useState, useEffect } from 'react';
import { WaitlistEntryDto, BookingDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface WaitlistStatusCardProps {
  entry: WaitlistEntryDto;
  onLeave: () => void;
  onOfferAccepted: (booking: BookingDto) => void;
}

export const WaitlistStatusCard: React.FC<WaitlistStatusCardProps> = ({
  entry,
  onLeave,
  onOfferAccepted
}) => {
  const [leaving, setLeaving] = useState<boolean>(false);
  const [accepting, setAccepting] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);

  const offer = entry.activeOffer;

  useEffect(() => {
    if (!offer) return;

    const updateRemaining = () => {
      const targetTime = new Date(offer.expiresAt).getTime();
      const now = Date.now();
      const diffSeconds = Math.max(0, Math.floor((targetTime - now) / 1000));
      setSecondsRemaining(diffSeconds);
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [offer]);

  const handleLeave = async () => {
    if (!window.confirm('Are you sure you want to leave the waitlist? You will forfeit your position.')) return;
    setLeaving(true);
    const res = await apiClient('/api/waitlist/leave', {
      method: 'POST',
      body: JSON.stringify({
        showId: entry.showId,
        category: entry.category
      })
    });
    if (res.success) {
      onLeave();
    }
    setLeaving(false);
  };

  const handleAcceptOffer = async () => {
    if (!offer) return;
    setAccepting(true);
    const res = await apiClient<BookingDto>(`/api/waitlist/offers/${offer.id}/accept`, {
      method: 'POST'
    });
    if (res.success) {
      onOfferAccepted(res.data);
    }
    setAccepting(false);
  };

  const handleRejectOffer = async () => {
    if (!offer) return;
    if (!window.confirm('Decline this offer? The seats will immediately be offered to the next customer in line.')) return;
    await apiClient(`/api/waitlist/offers/${offer.id}/reject`, {
      method: 'POST'
    });
    onLeave();
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  return (
    <div className={`waitlist-status-banner card ${offer ? 'has-active-offer' : ''}`}>
      {offer ? (
        <div className="waitlist-offer-layout">
          <div className="offer-header">
            <span className="offer-badge-icon">🎉</span>
            <div>
              <h3 className="offer-title">Seats Are Ready for You!</h3>
              <p className="offer-sub">
                {entry.requestedSeatCount} seat{entry.requestedSeatCount === 1 ? '' : 's'} in {entry.category} Tier freed up and reserved exclusively for you.
              </p>
            </div>
            <div className="offer-clock">
              <span className="clock-digits text-warning">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
              <span className="clock-label">TO CLAIM</span>
            </div>
          </div>

          <div className="offer-actions">
            <button
              className="button button-success"
              onClick={handleAcceptOffer}
              disabled={accepting}
            >
              {accepting ? 'Confirming...' : 'Claim & Complete Booking 🎟️'}
            </button>
            <button className="button button-outline" onClick={handleRejectOffer}>
              Decline Offer
            </button>
          </div>
        </div>
      ) : (
        <div className="waitlist-queue-layout">
          <div className="queue-left">
            <span className="queue-rank-badge">#{entry.queuePosition}</span>
            <div>
              <div className="queue-title">
                Active in {entry.category} Priority Queue
              </div>
              <p className="queue-sub">
                Group of <strong>{entry.requestedSeatCount}</strong> • {entry.totalInQueue} waiting in FIFO queue
              </p>
            </div>
          </div>

          <div className="queue-right">
            <button
              className="button button-ghost button-sm"
              onClick={handleLeave}
              disabled={leaving}
            >
              {leaving ? 'Leaving...' : 'Leave Queue'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
