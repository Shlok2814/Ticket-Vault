import { BookingDto } from '@ticket-booking/shared';

export function renderTicketHtml(booking: BookingDto, recipientName: string, qrCodeDataUrl: string): string {
  const event = booking.show.event;
  const venue = booking.show.venue;
  const dateStr = new Date(booking.show.startTime).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const timeStr = new Date(booking.show.startTime).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });

  const seatBadges = booking.seats
    .map(
      (s) =>
        `<span style="display:inline-block;padding:6px 12px;background:#6366f1;color:#ffffff;border-radius:6px;font-weight:700;font-size:14px;margin:3px;">Row ${s.rowLabel} - Seat ${s.seatNumber} (${s.category})</span>`
    )
    .join(' ');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Tickets: ${event?.title ?? 'Event'}</title>
</head>
<body style="margin:0;padding:0;background-color:#090d16;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f9fafb;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#090d16;padding:30px 15px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#131b2e;border:1px solid rgba(255,255,255,0.1);border-radius:16px;overflow:hidden;box-shadow:0 20px 40px rgba(0,0,0,0.5);">
          
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1 0%,#a855f7 100%);padding:25px 30px;">
              <table width="100%">
                <tr>
                  <td>
                    <h1 style="margin:0;font-size:22px;color:#ffffff;font-weight:800;letter-spacing:-0.02em;">TicketVault Confirmation</h1>
                    <p style="margin:5px 0 0 0;font-size:13px;color:rgba(255,255,255,0.85);">Booking Reference: #${booking.id.slice(0, 8).toUpperCase()}</p>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;background:rgba(0,0,0,0.25);color:#34d399;font-weight:800;font-size:12px;padding:5px 12px;border-radius:9999px;">CONFIRMED</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:30px;">
              <p style="font-size:16px;margin:0 0 20px 0;color:#9ca3af;">Hello <strong style="color:#f9fafb;">${recipientName}</strong>, your reservation is confirmed!</p>
              
              <div style="background:rgba(0,0,0,0.3);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:20px;margin-bottom:25px;">
                <h2 style="margin:0 0 8px 0;font-size:20px;color:#f9fafb;">${event?.title ?? 'Live Event'}</h2>
                <p style="margin:0 0 12px 0;color:#60a5fa;font-size:14px;font-weight:600;">🗓️ ${dateStr} • ⏰ ${timeStr}</p>
                <p style="margin:0;color:#9ca3af;font-size:14px;">📍 <strong>${venue?.name ?? 'Venue'}</strong> — ${venue?.address ?? ''}, ${venue?.city ?? ''}</p>
              </div>

              <div style="margin-bottom:25px;">
                <h3 style="margin:0 0 10px 0;font-size:13px;text-transform:uppercase;letter-spacing:0.05em;color:#9ca3af;">Reserved Seats (${booking.seats.length})</h3>
                <div>
                  ${seatBadges}
                </div>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="background:#0b101e;border:1px dashed rgba(255,255,255,0.15);border-radius:12px;padding:20px;text-align:center;">
                <tr>
                  <td align="center">
                    <p style="margin:0 0 12px 0;font-size:13px;font-weight:700;letter-spacing:0.05em;color:#9ca3af;text-transform:uppercase;">Official Cryptographic Digital Entry Pass</p>
                    <img src="${qrCodeDataUrl}" alt="Ticket QR Code" width="180" height="180" style="display:block;margin:0 auto;border-radius:8px;background:#ffffff;padding:8px;" />
                    <p style="margin:12px 0 0 0;font-size:12px;color:#6b7280;">Present this QR code at the venue gate for instant cryptographic check-in.</p>
                  </td>
                </tr>
              </table>

              <table width="100%" style="margin-top:25px;border-top:1px solid rgba(255,255,255,0.08);padding-top:15px;">
                <tr>
                  <td style="font-size:14px;color:#9ca3af;">Total Amount Paid:</td>
                  <td align="right" style="font-size:18px;font-weight:800;color:#10b981;">$${booking.totalPrice.toFixed(2)} USD</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background:#0c111e;padding:15px 30px;border-top:1px solid rgba(255,255,255,0.05);text-align:center;">
              <p style="margin:0;font-size:12px;color:#6b7280;">Powered by TicketVault High-Concurrency Ticketing Engine</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}
