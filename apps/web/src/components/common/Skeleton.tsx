import React from 'react';

export const SkeletonCard: React.FC = () => {
  return (
    <div className="skeleton-card card">
      <div className="skeleton-line skeleton-img" />
      <div className="skeleton-line skeleton-title" />
      <div className="skeleton-line skeleton-subtitle" />
      <div className="skeleton-footer">
        <div className="skeleton-line skeleton-price" />
        <div className="skeleton-line skeleton-btn" />
      </div>
    </div>
  );
};

export const SkeletonSeatMap: React.FC = () => {
  return (
    <div className="skeleton-seatmap-wrapper">
      <div className="skeleton-header">
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-line skeleton-subtitle" />
      </div>
      <div className="skeleton-canvas">
        <div className="skeleton-stage" />
        <div className="skeleton-grid-pattern">
          {Array.from({ length: 48 }).map((_, idx) => (
            <div key={idx} className="skeleton-seat-node" />
          ))}
        </div>
      </div>
    </div>
  );
};
