import { IEmailService, TicketEmailPayload } from './email.interface.js';

export class DevEmailService implements IEmailService {
  async sendTicketEmail(payload: TicketEmailPayload): Promise<boolean> {
    const divider = '='.repeat(60);
    process.stdout.write(`\n${divider}\n`);
    process.stdout.write(`[DEV EMAIL SENDER] Ticket Email Dispatched\n`);
    process.stdout.write(`To: ${payload.recipientName} <${payload.to}>\n`);
    process.stdout.write(`Event: ${payload.booking.show.event?.title}\n`);
    process.stdout.write(`Venue: ${payload.booking.show.venue?.name}\n`);
    process.stdout.write(`Seats: ${payload.booking.seats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(', ')}\n`);
    process.stdout.write(`Total: $${payload.booking.totalPrice.toFixed(2)}\n`);
    process.stdout.write(`Token Signature: ${payload.booking.ticketToken.slice(0, 32)}...\n`);
    process.stdout.write(`QR Code: Data URL Generated (${payload.qrCodeDataUrl.length} chars)\n`);
    process.stdout.write(`${divider}\n\n`);
    return true;
  }
}
