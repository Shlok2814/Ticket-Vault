import React, { useState, useEffect } from 'react';
import { ShowAnalyticsDto, PricingSignal } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface ShowAnalyticsModalProps {
  isOpen: boolean;
  showId: string | null;
  onClose: () => void;
}

export const ShowAnalyticsModal: React.FC<ShowAnalyticsModalProps> = ({
  isOpen,
  showId,
  onClose
}) => {
  const [analytics, setAnalytics] = useState<ShowAnalyticsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && showId) {
      fetchAnalytics(showId);
    }
  }, [isOpen, showId]);

  const fetchAnalytics = async (id: string) => {
    setLoading(true);
    setErrorMessage(null);
    const res = await apiClient<ShowAnalyticsDto>(`/api/shows/${id}/analytics`);
    if (res.success) {
      setAnalytics(res.data);
    } else {
      setErrorMessage(res.error.message);
    }
    setLoading(false);
  };

  if (!isOpen) return null;

  const renderDonut = () => {
    if (!analytics) return null;
    const total = analytics.totalCapacity || 1;
    const bookedPct = analytics.totalBooked / total;
    const heldPct = analytics.totalHeld / total;

    const size = 160;
    const strokeWidth = 24;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    const bookedOffset = 0;
    const bookedDash = bookedPct * circumference;

    const heldOffset = bookedDash;
    const heldDash = heldPct * circumference;

    return (
      <div className="donut-chart-container">
        <svg width={size} height={size} className="donut-svg">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={strokeWidth}
          />
          {bookedPct > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#10b981"
              strokeWidth={strokeWidth}
              strokeDasharray={`${bookedDash} ${circumference}`}
              strokeDashoffset={-bookedOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          )}
          {heldPct > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#f59e0b"
              strokeWidth={strokeWidth}
              strokeDasharray={`${heldDash} ${circumference}`}
              strokeDashoffset={-heldOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          )}
        </svg>
        <div className="donut-center-label">
          <span className="donut-pct">{analytics.overallOccupancyPercent}%</span>
          <span className="donut-sub">Sold</span>
        </div>
      </div>
    );
  };

  const getAdvisoryBadgeClass = (signal: PricingSignal) => {
    if (signal === 'UNDERPRICED') return 'badge-underpriced';
    if (signal === 'OVERPRICED') return 'badge-overpriced';
    return 'badge-optimal';
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content analytics-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Revenue & Booking Analytics</h2>
            {analytics && (
              <p className="modal-subtitle">
                {analytics.eventTitle} — {analytics.venueName} ({new Date(analytics.startTime).toLocaleDateString()})
              </p>
            )}
          </div>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        {loading ? (
          <div className="empty-state">Computing real-time analytics & pricing heuristics...</div>
        ) : analytics ? (
          <div className="analytics-content">
            <div className="analytics-summary-grid">
              <div className="analytics-stat-card">
                <span className="stat-card-title">Gross Revenue</span>
                <span className="stat-card-val text-success">₹{analytics.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="analytics-stat-card">
                <span className="stat-card-title">Tickets Sold</span>
                <span className="stat-card-val">{analytics.totalBooked} <span className="stat-card-max">/ {analytics.totalCapacity}</span></span>
              </div>
              <div className="analytics-stat-card">
                <span className="stat-card-title">Active Holds</span>
                <span className="stat-card-val text-warning">{analytics.totalHeld}</span>
              </div>
              <div className="analytics-stat-card">
                <span className="stat-card-title">Waitlist Queue</span>
                <span className="stat-card-val text-primary" style={{ color: '#a855f7' }}>
                  {analytics.waitlistDepth?.totalWaitingCount ?? 0}
                </span>
              </div>
            </div>

            <div className="donut-and-legend card">
              {renderDonut()}
              <div className="donut-legend">
                <div className="legend-item">
                  <span className="legend-dot" style={{ background: '#10b981' }} />
                  <span>Sold: <strong>{analytics.totalBooked}</strong> ({analytics.overallOccupancyPercent}%)</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot" style={{ background: '#f59e0b' }} />
                  <span>Held: <strong>{analytics.totalHeld}</strong></span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot" style={{ background: 'rgba(255, 255, 255, 0.2)' }} />
                  <span>Available: <strong>{analytics.totalAvailable}</strong></span>
                </div>
              </div>
            </div>

            {analytics.waitlistDepth && (
              <div className="waitlist-depth-card card">
                <div className="waitlist-depth-header">
                  <div>
                    <h3 className="section-subtitle">⚡ Real-Time Waitlist Depth & Suppressed Demand</h3>
                    <p className="stat-label">
                      Track customer queue backlogs for sold-out tiers to gauge demand for encore shows or premium price hikes
                    </p>
                  </div>
                  <span className="waitlist-total-pill">
                    {analytics.waitlistDepth.totalWaitingCount} waiting
                  </span>
                </div>

                <div className="waitlist-depth-grid">
                  {analytics.waitlistDepth.categories.map((cat) => (
                    <div key={cat.category} className="depth-category-card">
                      <span className={`cat-pill cat-${cat.category.toLowerCase()}`}>{cat.category}</span>
                      <div className="depth-numbers">
                        <span className="depth-count">{cat.waitingCount}</span>
                        <span className="depth-label">Customers Waiting</span>
                      </div>
                      <div className="depth-seats">
                        {cat.totalRequestedSeats} total seats requested
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="category-breakdown-section">
              <h3 className="section-subtitle">Seat Category Demand & Pricing Advisories</h3>

              <div className="category-analytics-list">
                {analytics.categories.map((cat) => (
                  <div key={cat.category} className="cat-analytics-card card">
                    <div className="cat-card-header">
                      <div className="cat-title-group">
                        <span className={`cat-pill cat-${cat.category.toLowerCase()}`}>{cat.category}</span>
                        <span className="cat-price-tag">₹{cat.price.toFixed(2)} / ticket</span>
                      </div>

                      <div className={`pricing-advisory-badge ${getAdvisoryBadgeClass(cat.advisory.signal)}`}>
                        {cat.advisory.signal === 'UNDERPRICED' && '⚡ Underpriced (High Velocity)'}
                        {cat.advisory.signal === 'OVERPRICED' && '⚠️ Overpriced (Low Velocity)'}
                        {cat.advisory.signal === 'OPTIMAL' && '✅ Optimal Pricing'}
                      </div>
                    </div>

                    <div className="cat-progress-track">
                      <div
                        className="cat-progress-fill"
                        style={{ width: `${cat.occupancyPercent}%` }}
                      />
                    </div>

                    <div className="cat-stats-row">
                      <span>Sold: <strong>{cat.bookedSeats} / {cat.totalSeats}</strong> ({cat.occupancyPercent}%)</span>
                      <span>Revenue: <strong className="text-success">₹{cat.revenue.toFixed(2)}</strong></span>
                    </div>

                    <div className="advisory-box">
                      <div className="advisory-msg">{cat.advisory.message}</div>
                      <div className="advisory-action">💡 {cat.advisory.suggestedAction}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
