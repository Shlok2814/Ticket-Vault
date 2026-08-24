import React, { useState, useEffect } from 'react';
import {
  ShowLiveSeatDto,
  SeatCategory,
  BestSeatRecommendation,
  findBestSeatsForGroup,
  BatchHoldResult
} from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { useAuth } from '../../context/AuthContext';

interface BestSeatsFinderProps {
  showId: string;
  seats: ShowLiveSeatDto[];
  onHighlightSeats: (seatIds: string[]) => void;
  onBatchHoldSuccess: (heldSeatIds: string[], expiresAt: number) => void;
  onError: (message: string) => void;
}

export const BestSeatsFinder: React.FC<BestSeatsFinderProps> = ({
  showId,
  seats,
  onHighlightSeats,
  onBatchHoldSuccess,
  onError
}) => {
  const { user } = useAuth();
  const [partySize, setPartySize] = useState<number>(2);
  const [categoryPreference, setCategoryPreference] = useState<SeatCategory | 'ANY'>('ANY');
  const [recommendation, setRecommendation] = useState<BestSeatRecommendation | null>(null);
  const [holding, setHolding] = useState<boolean>(false);

  useEffect(() => {
    const result = findBestSeatsForGroup(seats, partySize, categoryPreference);
    setRecommendation(result);

    if (result) {
      onHighlightSeats(result.seats.map((s) => s.id));
    } else {
      onHighlightSeats([]);
    }
  }, [seats, partySize, categoryPreference]);

  const handleHoldRecommendation = async () => {
    if (!user) {
      onError('Please sign in to reserve seats');
      return;
    }

    if (!recommendation || recommendation.seats.length === 0) return;

    setHolding(true);
    const seatIds = recommendation.seats.map((s) => s.id);

    const res = await apiClient<BatchHoldResult>(`/api/shows/${showId}/seats/hold-batch`, {
      method: 'POST',
      body: JSON.stringify({ seatIds })
    });

    if (res.success) {
      onBatchHoldSuccess(res.data.seatIds, res.data.expiresAt);
      onHighlightSeats([]);
    } else {
      onError(res.error.message);
    }

    setHolding(false);
  };

  if (seats.length === 0) {
    return null;
  }

  return (
    <div className="best-seats-finder-card card">
      <div className="finder-header">
        <div className="finder-title-group">
          <span className="finder-sparkle-icon">✨</span>
          <div>
            <h3 className="finder-title">Smart Group Seat Finder</h3>
            <p className="finder-subtitle">
              Calculates optimal central viewing angle & contiguous row clusters
            </p>
          </div>
        </div>
      </div>

      <div className="finder-controls-grid">
        <div className="finder-control-field">
          <label className="control-label">Party Size</label>
          <div className="finder-stepper">
            <button
              type="button"
              className="stepper-btn"
              onClick={() => setPartySize((p) => Math.max(1, p - 1))}
              disabled={partySize <= 1}
            >
              -
            </button>
            <span className="party-count-display">{partySize} {partySize === 1 ? 'Guest' : 'Guests'}</span>
            <button
              type="button"
              className="stepper-btn"
              onClick={() => setPartySize((p) => Math.min(6, p + 1))}
              disabled={partySize >= 6}
            >
              +
            </button>
          </div>
        </div>

        <div className="finder-control-field">
          <label className="control-label">Category Preference</label>
          <div className="finder-category-chips">
            {(['ANY', SeatCategory.PREMIUM, SeatCategory.STANDARD, SeatCategory.ECONOMY] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-chip-btn ${categoryPreference === cat ? 'active' : ''}`}
                onClick={() => setCategoryPreference(cat)}
              >
                {cat === 'ANY' ? '🌟 Any' : cat === SeatCategory.PREMIUM ? '💎 Premium' : cat === SeatCategory.STANDARD ? '🔷 Standard' : '🟢 Economy'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {recommendation ? (
        <div className="recommendation-result-box">
          <div className="recommendation-top">
            <div className="recommendation-status-row">
              <span className={`block-badge ${recommendation.isSplit ? 'is-split' : 'is-contiguous'}`}>
                {recommendation.isSplit ? '⚠️ Nearest Split Fallback' : '⭐ Single Contiguous Block'}
              </span>
              <span className="score-pill">
                Quality: {recommendation.score}/100
              </span>
            </div>
            <div className="recommendation-desc">{recommendation.description}</div>
          </div>

          <div className="recommended-seats-preview">
            <div className="recommended-chips-scroll">
              {recommendation.seats.map((s) => (
                <span key={s.id} className="rec-seat-tag">
                  {s.rowLabel}{s.seatNumber}
                </span>
              ))}
            </div>
            <div className="rec-price-summary">
              <span className="rec-price-val">₹{recommendation.totalPrice.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            className="button button-full button-success finder-action-btn"
            onClick={handleHoldRecommendation}
            disabled={holding}
          >
            {holding ? 'Holding Seats...' : `Hold These ${recommendation.seats.length} Seats (₹${recommendation.totalPrice.toFixed(2)}) 🎟️`}
          </button>
        </div>
      ) : (
        <div className="no-recommendation-box">
          <span>❌ No available seat combinations for a party of {partySize} in this category.</span>
        </div>
      )}
    </div>
  );
};
