import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from './env.js';

export const isLiveRazorpayConfigured =
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) &&
  !env.RAZORPAY_KEY_ID.startsWith('rzp_test_luxeStoreDemo');

export const isProductionRazorpayKey = env.RAZORPAY_KEY_ID.startsWith('rzp_live_');

function getEffectiveSigningSecret(): string {
  return env.RAZORPAY_KEY_SECRET || env.JWT_ACCESS_SECRET;
}

let razorpayClient: Razorpay | null = null;

export function getRazorpayClient(): Razorpay | null {
  if (!isLiveRazorpayConfigured) return null;
  if (!razorpayClient) {
    razorpayClient = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET
    });
  }
  return razorpayClient;
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = getEffectiveSigningSecret();
  if (!secret || !params.razorpaySignature) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(params.razorpaySignature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(rawBody: string | Buffer, signature: string | undefined): boolean {
  const secret = env.RAZORPAY_WEBHOOK_SECRET || getEffectiveSigningSecret();
  if (!secret || !signature) return false;

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function signTestRazorpayPayment(razorpayOrderId: string, razorpayPaymentId: string): string {
  return crypto
    .createHmac('sha256', getEffectiveSigningSecret())
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}
