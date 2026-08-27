import React from 'react';
import { BookingDto } from '@ticket-booking/shared';
import { getSafePosterUrl } from '../../utils/poster-images';

interface BookingConfirmationProps {
  booking: BookingDto;
  onDone: () => void;
}

export const BookingConfirmation: React.FC<BookingConfirmationProps> = ({ booking, onDone }) => {
  const event = booking.show.event;
  const venue = booking.show.venue;

  const bookingRef = booking.id.slice(0, 8).toUpperCase();

  const handleAddToCalendar = () => {
    const title = event?.title || 'TicketVault Event';
    const description = `Tickets for ${title} at ${venue?.name}. Seats: ${booking.seats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(', ')}`;
    const location = `${venue?.name}, ${venue?.address}, ${venue?.city}`;

    const startDate = new Date(booking.show.startTime);
    const endDate = new Date(booking.show.endTime || startDate.getTime() + (event?.durationMin || 120) * 60 * 1000);

    const formatDateForIcs = (d: Date) => {
      return d.toISOString().replace(/-|:|\.\d+/g, '');
    };

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TicketVault//Booking Confirmation//EN',
      'BEGIN:VEVENT',
      `UID:${booking.id}@ticketvault.com`,
      `DTSTAMP:${formatDateForIcs(new Date())}`,
      `DTSTART:${formatDateForIcs(startDate)}`,
      `DTEND:${formatDateForIcs(endDate)}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${title.replace(/\s+/g, '_')}_Ticket.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintTicket = () => {
    window.print();
  };

  return (
    <div className="confirmation-page-wrapper">
      <div className="confirmation-celebration-card">
        <div className="celebration-badge">🎉</div>
        <h1 className="celebration-title">Booking Confirmed!</h1>
        <p className="celebration-sub">
          Your ticket pass is ready. A confirmation email with entry bar-code has been sent to{' '}
          <strong>{booking.user?.email || 'your registered account'}</strong>.
        </p>
      </div>

      <div className="digital-cinema-ticket-card">
        <div className="ticket-header-strip">
          <div className="ticket-brand">
            <span className="brand-icon">🎟️</span>
            <span className="brand-name">TicketVault Pass</span>
          </div>
          <span className="ticket-ref-badge">BOOKING REF: #{bookingRef}</span>
        </div>

        <div className="ticket-main-section">
          <div className="ticket-show-overview">
            <img
              src={getSafePosterUrl(event?.posterUrl, event?.type, event?.title)}
              alt={event?.title || 'Event'}
              className="ticket-poster-img"
            />

            <div className="ticket-overview-meta">
              <span className={`hero-type-pill cat-${event?.type.toLowerCase()}`}>
                {event?.type}
              </span>
              <h2 className="ticket-movie-title">{event?.title}</h2>
              <p className="ticket-venue-address">
                📍 {venue?.name} • {venue?.address}, {venue?.city}
              </p>
              <div className="ticket-sound-badges">
                <span className="hero-spec-tag">DOLBY ATMOS 7.1</span>
                <span className="hero-spec-tag">4K LASER</span>
                <span className="hero-spec-tag">M-TICKET</span>
              </div>
            </div>
          </div>

          <div className="ticket-perforated-notch-row">
            <div className="notch-left" />
            <div className="perforated-dashed-line" />
            <div className="notch-right" />
          </div>

          <div className="ticket-timing-grid">
            <div className="timing-box">
              <span className="timing-label">DATE</span>
              <span className="timing-val">
                {new Date(booking.show.startTime).toLocaleDateString([], {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </span>
            </div>
            <div className="timing-box">
              <span className="timing-label">TIME</span>
              <span className="timing-val">
                {new Date(booking.show.startTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
            <div className="timing-box">
              <span className="timing-label">TICKETS</span>
              <span className="timing-val">{booking.seats.length} Person(s)</span>
            </div>
            <div className="timing-box">
              <span className="timing-label">TOTAL PAID</span>
              <span className="timing-val price-highlight">₹{booking.totalPrice.toFixed(2)}</span>
            </div>
          </div>

          <div className="ticket-confirmed-seats-block">
            <span className="seats-block-label">CONFIRMED SEATS</span>
            <div className="seats-block-pills">
              {booking.seats.map((seat) => (
                <span key={seat.id} className="seat-ticket-badge">
                  Row {seat.rowLabel} — Seat {seat.seatNumber} ({seat.category})
                </span>
              ))}
            </div>
          </div>

          <div className="ticket-qr-verification-section">
            <div className="ticket-qr-frame">
              {booking.qrCodeDataUrl ? (
                <img
                  src={booking.qrCodeDataUrl}
                  alt="Scannable HMAC Ticket QR Code"
                  className="ticket-qr-image"
                />
              ) : (
                <div className="qr-placeholder-box">QR PASS</div>
              )}
            </div>

            <div className="ticket-qr-meta">
              <h4 className="qr-meta-title">Gate Entry Verification Code</h4>
              <p className="qr-meta-instructions">
                Show this digital QR pass at the entrance scanner or usher turnstile for instant check-in.
              </p>
              <span className="qr-crypto-signature">
                HMAC-SHA256: {booking.ticketToken ? `${booking.ticketToken.slice(0, 28)}...` : 'SIGNED'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="confirmation-cta-actions-bar">
        <button
          type="button"
          className="button button-outline"
          onClick={handleAddToCalendar}
        >
          📅 Add to Calendar (.ics)
        </button>

        <button
          type="button"
          className="button button-outline"
          onClick={handlePrintTicket}
        >
          🖨️ Download / Print Ticket Pass
        </button>

        <button
          type="button"
          className="button button-danger"
          onClick={onDone}
        >
          Explore More Shows →
        </button>
      </div>
    </div>
  );
};
