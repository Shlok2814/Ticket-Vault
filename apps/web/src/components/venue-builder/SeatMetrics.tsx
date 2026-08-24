import React from 'react';
import { SeatCategory } from '@ticket-booking/shared';
import { CanvasSeat } from './types';

interface SeatMetricsProps {
  seats: CanvasSeat[];
}

export const SeatMetrics: React.FC<SeatMetricsProps> = ({ seats }) => {
  const total = seats.length;
  const premium = seats.filter((s) => s.category === SeatCategory.PREMIUM).length;
  const standard = seats.filter((s) => s.category === SeatCategory.STANDARD).length;
  const economy = seats.filter((s) => s.category === SeatCategory.ECONOMY).length;
  const accessible = seats.filter((s) => s.isAccessible).length;

  return (
    <div className="metrics-bar">
      <div className="metric-pill">
        <span className="metric-label">Total Seats</span>
        <span className="metric-val">{total}</span>
      </div>

      <div className="metric-pill metric-premium">
        <span className="metric-dot" />
        <span className="metric-label">Premium</span>
        <span className="metric-val">{premium}</span>
      </div>

      <div className="metric-pill metric-standard">
        <span className="metric-dot" />
        <span className="metric-label">Standard</span>
        <span className="metric-val">{standard}</span>
      </div>

      <div className="metric-pill metric-economy">
        <span className="metric-dot" />
        <span className="metric-label">Economy</span>
        <span className="metric-val">{economy}</span>
      </div>

      <div className="metric-pill metric-accessible">
        <span className="metric-dot" />
        <span className="metric-label">Accessible</span>
        <span className="metric-val">{accessible}</span>
      </div>
    </div>
  );
};
