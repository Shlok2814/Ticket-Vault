import { IEmailService } from './email.interface.js';
import { SmtpEmailService } from './smtp-email.service.js';

export const emailService: IEmailService = new SmtpEmailService();
