import crypto from 'crypto';
import QRCode from 'qrcode';
import { env } from '../config/env.js';

export interface TicketPayload {
  bookingId: string;
  showId: string;
  userId: string;
  seatCount: number;
  issuedAt: number;
}

export class TicketTokenService {
  private static getSecret(): string {
    return env.JWT_ACCESS_SECRET;
  }

  static signTicket(payload: TicketPayload): string {
    const dataString = JSON.stringify(payload);
    const base64Data = Buffer.from(dataString, 'utf8').toString('base64url');
    const hmac = crypto.createHmac('sha256', this.getSecret());
    hmac.update(base64Data);
    const signature = hmac.digest('base64url');
    return `${base64Data}.${signature}`;
  }

  static verifyTicket(token: string): TicketPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 2) return null;

      const [base64Data, signature] = parts;
      const hmac = crypto.createHmac('sha256', this.getSecret());
      hmac.update(base64Data);
      const expectedSignature = hmac.digest('base64url');

      const expectedBuffer = Buffer.from(expectedSignature);
      const actualBuffer = Buffer.from(signature);

      if (expectedBuffer.length !== actualBuffer.length) return null;
      if (!crypto.timingSafeEqual(expectedBuffer, actualBuffer)) return null;

      const jsonString = Buffer.from(base64Data, 'base64url').toString('utf8');
      return JSON.parse(jsonString) as TicketPayload;
    } catch {
      return null;
    }
  }

  static async generateQrCodeDataUrl(text: string): Promise<string> {
    return QRCode.toDataURL(text, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 256,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    });
  }
}
