import nodemailer from 'nodemailer';
import { env } from './env.js';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
      }
    });
  }
  return transporter;
}

export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ delivered: boolean; mode: 'smtp' | 'dev-log' }> {
  const client = getTransporter();
  if (!client) {
    if (env.NODE_ENV !== 'test') {
      console.info(`[MAILER:DEV] To=${options.to} | Subject="${options.subject}"`);
    }
    return { delivered: true, mode: 'dev-log' };
  }

  await client.sendMail({
    from: env.SMTP_FROM,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text
  });
  return { delivered: true, mode: 'smtp' };
}
