import React, { useState, useEffect } from 'react';
import { BookingDto, BookingStatus } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { getResilientBookings } from '../../services/seatmap-fallback';

interface MyBookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MyBookingsModal: React.FC<MyBookingsModalProps> = ({ isOpen, onClose }) => {
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<BookingDto | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchBookings();
    }
  }, [isOpen]);

  const fetchBookings = async () => {
    setLoading(true);
    const local = getResilientBookings();
    try {
      const res = await apiClient<BookingDto[]>('/api/bookings/my-bookings');
      if (res.success && res.data) {
        const merged = [...res.data];
        local.forEach((lb) => {
          if (!merged.some((b) => b.id === lb.id)) {
            merged.push(lb);
          }
        });
        setBookings(merged);
      } else {
        setBookings(local);
      }
    } catch {
      setBookings(local);
    }
    setLoading(false);
  };

  const handleCancelBooking = async (booking: BookingDto) => {
    if (
      !window.confirm(
        `Are you sure you want to cancel booking #${booking.id.slice(0, 8).toUpperCase()}? Your seats will be released back to inventory or assigned to waiting customers immediately.`
      )
    ) {
      return;
    }

    setCancellingId(booking.id);
    setFeedbackMessage(null);

    const res = await apiClient<{ cancelled: boolean }>(`/api/bookings/${booking.id}/cancel`, {
      method: 'POST'
    });

    if (res.success) {
      setFeedbackMessage(`Booking #${booking.id.slice(0, 8).toUpperCase()} cancelled successfully.`);
      fetchBookings();
      if (selectedTicket?.id === booking.id) {
        setSelectedTicket(null);
      }
    } else {
      setFeedbackMessage(`Error: ${res.error.message}`);
    }

    setCancellingId(null);
  };

  const handleDownloadIcs = (booking: BookingDto) => {
    const show = booking.show;
    const startTime = new Date(show.startTime);
    const endTime = new Date(show.endTime);

    const formatIcsDate = (date: Date): string => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const seatsSummary = booking.seats.map((s) => `Row ${s.rowLabel} Seat ${s.seatNumber}`).join(', ');

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TicketVault//Ticket Booking System//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:ticketvault-${booking.id}@ticketvault.app`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(startTime)}`,
      `DTEND:${formatIcsDate(endTime)}`,
      `SUMMARY:${show.event?.title} at ${show.venue?.name}`,
      `DESCRIPTION:Booking #${booking.id.slice(0, 8).toUpperCase()}\\nSeats: ${seatsSummary}\\nVenue: ${show.venue?.name}, ${show.venue?.address}, ${show.venue?.city}`,
      `LOCATION:${show.venue?.name}, ${show.venue?.address}, ${show.venue?.city}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Event_${show.event?.title.replace(/[^a-zA-Z0-9]/g, '_')}_Ticket.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = (booking: BookingDto) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const seatsHtml = booking.seats
      .map(
        (s) =>
          `<span style="display:inline-block;padding:6px 12px;background:#f3f4f6;border-radius:6px;margin:4px;font-weight:bold;font-size:14px;">Row ${s.rowLabel} — Seat ${s.seatNumber} (${s.category})</span>`
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Ticket #${booking.id.slice(0, 8).toUpperCase()} - ${booking.show.event?.title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #111827; }
          .pass-box { max-width: 600px; margin: 0 auto; border: 2px solid #e5e7eb; border-radius: 16px; overflow: hidden; }
          .header { background: #dc2626; color: white; padding: 24px; }
          .body { padding: 24px; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0; }
          .qr-section { text-align: center; margin: 24px 0; border-top: 1px dashed #e5e7eb; padding-top: 24px; }
        </style>
      </head>
      <body>
        <div class="pass-box">
          <div class="header">
            <h1 style="margin:0 0 6px 0;font-size:24px;">${booking.show.event?.title}</h1>
            <p style="margin:0;opacity:0.9;">📍 ${booking.show.venue?.name} • ${booking.show.venue?.city}</p>
          </div>
          <div class="body">
            <div class="info-grid">
              <div>
                <small style="color:#6b7280;text-transform:uppercase;font-weight:bold;">Date & Time</small>
                <div style="font-size:16px;font-weight:bold;margin-top:4px;">${new Date(booking.show.startTime).toLocaleString()}</div>
              </div>
              <div>
                <small style="color:#6b7280;text-transform:uppercase;font-weight:bold;">Booking Ref</small>
                <div style="font-size:16px;font-weight:bold;margin-top:4px;">#${booking.id.slice(0, 8).toUpperCase()}</div>
              </div>
              <div>
                <small style="color:#6b7280;text-transform:uppercase;font-weight:bold;">Amount Paid</small>
                <div style="font-size:16px;font-weight:bold;margin-top:4px;color:#10b981;">₹${booking.totalPrice.toFixed(2)}</div>
              </div>
            </div>
            <div>
              <small style="color:#6b7280;text-transform:uppercase;font-weight:bold;">Reserved Seats (${booking.seats.length})</small>
              <div style="margin-top:8px;">${seatsHtml}</div>
            </div>
            <div class="qr-section">
              <img src="${booking.qrCodeDataUrl}" width="160" height="160" />
              <p style="color:#6b7280;font-size:13px;margin:8px 0 0 0;">Cryptographically Signed Entry Pass</p>
            </div>
          </div>
        </div>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: selectedTicket ? '620px' : '760px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {selectedTicket ? '🎟️ Digital Entry Pass' : '🎟️ My Confirmed Bookings'}
            </h2>
            <p className="modal-subtitle">
              {selectedTicket
                ? `Booking #${selectedTicket.id.slice(0, 8).toUpperCase()}`
                : `${bookings.length} reservation record${bookings.length === 1 ? '' : 's'}`}
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {feedbackMessage && <div className="success-banner">{feedbackMessage}</div>}

        {selectedTicket ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <button
                className="button button-ghost button-sm"
                onClick={() => setSelectedTicket(null)}
              >
                ← Back to All Bookings
              </button>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="button button-outline button-sm"
                  onClick={() => handleDownloadIcs(selectedTicket)}
                >
                  📅 Add to Calendar (.ics)
                </button>
                <button
                  className="button button-outline button-sm"
                  onClick={() => handlePrintPdf(selectedTicket)}
                >
                  📄 Download PDF Ticket
                </button>
              </div>
            </div>

            <div className="digital-ticket-card" style={{ margin: 0 }}>
              <div className="ticket-top-banner">
                <div>
                  <h3 className="ticket-event-title">{selectedTicket.show.event?.title}</h3>
                  <p className="ticket-venue-info">
                    📍 {selectedTicket.show.venue?.name} ({selectedTicket.show.venue?.city})
                  </p>
                </div>
                <div className="ticket-ref-tag">
                  <span>REF</span>
                  <strong>#{selectedTicket.id.slice(0, 8).toUpperCase()}</strong>
                </div>
              </div>

              <div className="ticket-body">
                <div className="ticket-info-grid">
                  <div className="ticket-info-item">
                    <span className="info-label">Date & Time</span>
                    <span className="info-val">
                      {new Date(selectedTicket.show.startTime).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="info-label">Status</span>
                    <span className={`info-val ${selectedTicket.status === BookingStatus.CANCELLED ? 'text-danger' : 'text-success'}`}>
                      {selectedTicket.status === BookingStatus.CANCELLED
                        ? 'CANCELLED & REFUNDED'
                        : selectedTicket.checkedInAt
                        ? 'CHECKED IN'
                        : 'CONFIRMED'}
                    </span>
                  </div>
                </div>

                <div className="ticket-seats-section">
                  <span className="info-label">Seats ({selectedTicket.seats.length})</span>
                  <div className="ticket-seat-chips">
                    {selectedTicket.seats.map((s) => (
                      <span key={s.id} className="confirmed-seat-chip">
                        Row {s.rowLabel} — Seat {s.seatNumber} ({s.category})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="ticket-qr-container">
                  <div className="qr-box">
                    <img src={selectedTicket.qrCodeDataUrl} alt="QR Pass" className="ticket-qr-img" />
                  </div>
                  <div className="qr-instructions">
                    <h4>Signed Digital Pass</h4>
                    <p>Present at venue scanner for instant admission.</p>
                  </div>
                </div>

                {selectedTicket.status === BookingStatus.CONFIRMED && (
                  <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--bg-card-border)', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      className="button button-danger button-sm"
                      onClick={() => handleCancelBooking(selectedTicket)}
                      disabled={cancellingId === selectedTicket.id}
                    >
                      {cancellingId === selectedTicket.id ? 'Cancelling...' : 'Cancel Booking & Release Seats ✕'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="empty-state">Loading your ticket vault...</div>
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            You don't have any bookings yet. Browse shows to reserve your first seats!
          </div>
        ) : (
          <div className="my-bookings-list">
            {bookings.map((b) => (
              <div key={b.id} className={`booking-summary-card card ${b.status === BookingStatus.CANCELLED ? 'is-cancelled' : ''}`}>
                <div className="booking-card-top">
                  <div>
                    <h3 className="booking-card-title">{b.show.event?.title}</h3>
                    <p className="booking-card-venue">
                      📍 {b.show.venue?.name} •{' '}
                      {new Date(b.show.startTime).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="booking-card-price">₹{b.totalPrice.toFixed(2)}</span>
                    <div style={{ fontSize: '0.72rem', color: b.status === BookingStatus.CANCELLED ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {b.status === BookingStatus.CANCELLED ? 'CANCELLED' : `${b.seats.length} seat${b.seats.length === 1 ? '' : 's'}`}
                    </div>
                  </div>
                </div>

                <div className="booking-card-bottom">
                  <div className="booking-seat-tags">
                    {b.seats.map((s) => (
                      <span key={s.id} className="seat-badge-chip">
                        {s.rowLabel}{s.seatNumber}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="button button-sm button-outline" onClick={() => handleDownloadIcs(b)}>
                      📅 .ics
                    </button>
                    <button className="button button-sm button-outline" onClick={() => handlePrintPdf(b)}>
                      📄 PDF
                    </button>
                    <button className="button button-sm" onClick={() => setSelectedTicket(b)}>
                      View Pass 🎟️
                    </button>
                    {b.status === BookingStatus.CONFIRMED && (
                      <button
                        className="button button-sm button-danger"
                        onClick={() => handleCancelBooking(b)}
                        disabled={cancellingId === b.id}
                        title="Cancel booking and refund seats"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
