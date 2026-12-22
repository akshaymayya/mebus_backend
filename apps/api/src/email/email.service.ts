import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async sendEmail(to: string, subject: string, html: string) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
      throw new InternalServerErrorException(
        'Email service is not configured',
      );
    }

    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
    });

    if (error) {
      this.logger.error(
        `Resend failed: ${error.name} - ${error.message}`,
      );

      throw new InternalServerErrorException(
        'Failed to send email',
      );
    }

    return {
      messageId: data?.id,
    };
  }
}
