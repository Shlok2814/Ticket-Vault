import React, { useState, useEffect } from 'react';

interface HoldCountdownTimerProps {
  expiresAt: string | null;
  seatCount: number;
  totalPrice: number;
  onExpire: () => void;
}

export const HoldCountdownTimer: React.FC<HoldCountdownTimerProps> = ({
  expiresAt,
  seatCount,
  totalPrice,
  onExpire
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);

  useEffect(() => {
    if (!expiresAt) {
      setSecondsRemaining(0);
      return;
    }

    const calculateRemaining = () => {
      const targetTime = new Date(expiresAt).getTime();
      const now = Date.now();
      const diffSeconds = Math.max(0, Math.floor((targetTime - now) / 1000));
      setSecondsRemaining(diffSeconds);

      if (diffSeconds === 0) {
        onExpire();
      }
    };

    calculateRemaining();
    const interval = setInterval(calculateRemaining, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  if (!expiresAt || seatCount === 0 || secondsRemaining === 0) {
    return null;
  }

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const isUrgent = secondsRemaining < 120;

  return (
    <div className={`hold-timer-banner ${isUrgent ? 'is-urgent' : ''}`}>
      <div className="timer-left">
        <span className="timer-icon">⏳</span>
        <div>
          <div className="timer-title">
            Temporary Seat Hold: <strong>{seatCount}</strong> Seat{seatCount === 1 ? '' : 's'} Selected
          </div>
          <div className="timer-subtitle">
            Seats reserved exclusively for you. Complete booking before timer expires.
          </div>
        </div>
      </div>

      <div className="timer-right">
        <div className="timer-cost">
          <span className="cost-label">Total:</span>
          <span className="cost-val">₹{totalPrice.toFixed(2)}</span>
        </div>

        <div className="timer-clock">
          <span className="clock-digits">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          <span className="clock-label">REMAINING</span>
        </div>
      </div>
    </div>
  );
};
