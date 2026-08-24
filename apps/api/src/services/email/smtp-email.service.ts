import nodemailer from 'nodemailer';
import { IEmailService, TicketEmailPayload } from './email.interface.js';
import { renderTicketHtml } from './ticket-template.js';
import { DevEmailService } from './dev-email.service.js';

export class SmtpEmailService implements IEmailService {
  private transporter: nodemailer.Transporter | null = null;
  private fallbackService = new DevEmailService();

  constructor() {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || '587');
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
      });
    }
  }

  async sendTicketEmail(payload: TicketEmailPayload): Promise<boolean> {
    if (!this.transporter) {
      return this.fallbackService.sendTicketEmail(payload);
    }

    try {
      const html = renderTicketHtml(payload.booking, payload.recipientName, payload.qrCodeDataUrl);
      const from = process.env.EMAIL_FROM || 'tickets@ticketvault.dev';

      await this.transporter.sendMail({
        from,
        to: payload.to,
        subject: `Your Tickets: ${payload.booking.show.event?.title ?? 'TicketVault Reservation'}`,
        html
      });

      return true;
    } catch {
      return this.fallbackService.sendTicketEmail(payload);
    }
  }
}
