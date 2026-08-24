import React, { useState, useEffect } from 'react';
import { CheckInResultDto, BookingDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

export const CheckInScanner: React.FC = () => {
  const [tokenInput, setTokenInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [recentBookings, setRecentBookings] = useState<BookingDto[]>([]);
  const [scanResult, setScanResult] = useState<CheckInResultDto | null>(null);

  useEffect(() => {
    fetchRecentBookings();
  }, []);

  const fetchRecentBookings = async () => {
    const res = await apiClient<BookingDto[]>('/api/bookings/my-bookings');
    if (res.success) {
      setRecentBookings(res.data);
    }
  };

  const handlePerformCheckIn = async (tokenToVerify?: string) => {
    const token = tokenToVerify || tokenInput.trim();
    if (!token) return;

    setLoading(true);
    setScanResult(null);

    const res = await apiClient<CheckInResultDto>('/api/bookings/check-in', {
      method: 'POST',
      body: JSON.stringify({ ticketToken: token })
    });

    if (res.success) {
      setScanResult(res.data);
    } else {
      setScanResult({
        valid: false,
        message: res.error.message
      });
    }

    setLoading(false);
  };

  return (
    <div className="scanner-container card">
      <div className="scanner-header">
        <div className="scanner-badge-icon">📲</div>
        <div>
          <h2 className="card-title">Gate Entry & QR Scanner Simulation</h2>
          <p className="stat-label">
            Cryptographically verify HMAC ticket tokens and check in attendees in real time
          </p>
        </div>
      </div>

      <div className="scanner-grid">
        <div className="scanner-input-section">
          <div className="form-field">
            <label>Scan / Paste Ticket Token</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="eyJib29raW5nSWQiOi... (Scan QR or paste token)"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                style={{ flex: 1 }}
              />
              <button
                className="button"
                onClick={() => handlePerformCheckIn()}
                disabled={loading || !tokenInput.trim()}
              >
                {loading ? 'Verifying...' : 'Verify Entry'}
              </button>
            </div>
          </div>

          <div className="scanner-quick-test-box">
            <span className="quick-test-label">🧪 Quick Test with Recent Bookings:</span>
            {recentBookings.length === 0 ? (
              <p className="stat-label">No confirmed bookings available in active session to test.</p>
            ) : (
              <div className="quick-bookings-list">
                {recentBookings.map((b) => (
                  <div key={b.id} className="quick-booking-item">
                    <div>
                      <strong>{b.show.event?.title}</strong> ({b.seats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(', ')})
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Status: {b.checkedInAt ? `Checked in at ${new Date(b.checkedInAt).toLocaleTimeString()}` : 'Unchecked'}
                      </div>
                    </div>
                    <button
                      className="button button-outline button-sm"
                      onClick={() => {
                        setTokenInput(b.ticketToken);
                        handlePerformCheckIn(b.ticketToken);
                      }}
                    >
                      Scan Ticket
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="scanner-result-section">
          <h4 className="review-subtitle">Scanner Diagnostic Result</h4>

          {scanResult ? (
            <div className={`scan-result-card ${scanResult.valid ? 'is-valid' : 'is-invalid'}`}>
              <div className="result-status-header">
                <span className="result-icon">{scanResult.valid ? '✅' : '❌'}</span>
                <div>
                  <h3 className="result-headline">
                    {scanResult.valid ? 'VALID ENTRY GRANTED' : 'ENTRY REJECTED'}
                  </h3>
                  <p className="result-message">{scanResult.message}</p>
                </div>
              </div>

              {scanResult.attendeeName && (
                <div className="result-details-grid">
                  <div className="result-field">
                    <span className="result-label">Attendee</span>
                    <span className="result-val">{scanResult.attendeeName}</span>
                  </div>
                  <div className="result-field">
                    <span className="result-label">Event</span>
                    <span className="result-val">{scanResult.eventTitle}</span>
                  </div>
                  <div className="result-field">
                    <span className="result-label">Venue</span>
                    <span className="result-val">{scanResult.venueName}</span>
                  </div>
                  <div className="result-field">
                    <span className="result-label">Seats</span>
                    <span className="result-val text-success">
                      {scanResult.seats?.map((s) => `${s.rowLabel}${s.seatNumber}`).join(', ')}
                    </span>
                  </div>
                  {scanResult.checkedInAt && (
                    <div className="result-field" style={{ gridColumn: 'span 2' }}>
                      <span className="result-label">Checked-In Timestamp</span>
                      <span className="result-val">
                        {new Date(scanResult.checkedInAt).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'medium'
                        })}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="empty-scan-state">
              <span style={{ fontSize: '2.5rem' }}>📷</span>
              <p>Ready to verify. Scan a digital entry pass or pick a recent booking to simulate entry check-in.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
