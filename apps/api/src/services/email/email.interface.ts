import { BookingDto } from '@ticket-booking/shared';

export interface TicketEmailPayload {
  to: string;
  recipientName: string;
  booking: BookingDto;
  qrCodeDataUrl: string;
}

export interface IEmailService {
  sendTicketEmail(payload: TicketEmailPayload): Promise<boolean>;
}
