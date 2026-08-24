import React, { useState } from 'react';
import { SeatCategory, WaitlistEntryDto, ShowDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface JoinWaitlistModalProps {
  isOpen: boolean;
  show: ShowDto;
  initialCategory?: SeatCategory;
  onClose: () => void;
  onSuccess: (entry: WaitlistEntryDto) => void;
}

export const JoinWaitlistModal: React.FC<JoinWaitlistModalProps> = ({
  isOpen,
  show,
  initialCategory = SeatCategory.STANDARD,
  onClose,
  onSuccess
}) => {
  const [category, setCategory] = useState<SeatCategory>(initialCategory);
  const [requestedSeatCount, setRequestedSeatCount] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    const res = await apiClient<WaitlistEntryDto>('/api/waitlist/join', {
      method: 'POST',
      body: JSON.stringify({
        showId: show.id,
        category,
        requestedSeatCount
      })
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
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Join Priority Waitlist</h2>
            <p className="modal-subtitle">
              {show.event?.title} • {show.venue?.name}
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label>Target Seat Category</label>
            <div className="tab-group">
              <button
                type="button"
                className={`tab-btn ${category === SeatCategory.PREMIUM ? 'active' : ''}`}
                onClick={() => setCategory(SeatCategory.PREMIUM)}
              >
                💎 Premium
              </button>
              <button
                type="button"
                className={`tab-btn ${category === SeatCategory.STANDARD ? 'active' : ''}`}
                onClick={() => setCategory(SeatCategory.STANDARD)}
              >
                🔷 Standard
              </button>
              <button
                type="button"
                className={`tab-btn ${category === SeatCategory.ECONOMY ? 'active' : ''}`}
                onClick={() => setCategory(SeatCategory.ECONOMY)}
              >
                🟢 Economy
              </button>
            </div>
          </div>

          <div className="form-field">
            <label>Group Booking Preference</label>
            <div className="group-booking-box">
              <div className="group-booking-header">
                <div>
                  <strong>Notify me only if X+ seats free up together</strong>
                  <p className="group-subtext">
                    Ensures your group or family gets seated together rather than offered single orphan seats.
                  </p>
                </div>
              </div>

              <div className="seat-count-stepper">
                <span className="stepper-label">Seats Required:</span>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setRequestedSeatCount((c) => Math.max(1, c - 1))}
                    disabled={requestedSeatCount <= 1}
                  >
                    -
                  </button>
                  <span className="stepper-count">{requestedSeatCount}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setRequestedSeatCount((c) => Math.min(6, c + 1))}
                    disabled={requestedSeatCount >= 6}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="waitlist-rules-card">
            <div className="rule-item">⚡ <strong>FIFO Sorted Queue:</strong> Instant time-stamped priority in Redis.</div>
            <div className="rule-item">⏳ <strong>15-Minute Claim Window:</strong> If seats free up, they are held exclusively for you with an instant claim link.</div>
          </div>

          <button type="submit" className="button button-full" disabled={loading}>
            {loading ? 'Joining Queue...' : 'Confirm Waitlist Spot'}
          </button>
        </form>
      </div>
    </div>
  );
};
