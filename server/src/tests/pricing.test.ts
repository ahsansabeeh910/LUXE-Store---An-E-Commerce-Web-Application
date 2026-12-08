import { describe, expect, it } from 'vitest';
import { calculateCouponDiscount, calculateOrderPricing } from '../utils/pricing.js';
import {
  signTestRazorpayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature
} from '../config/razorpay.js';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

describe('Order Pricing & Coupon Calculations', () => {
  it('applies standard shipping below ₹500 and 18% GST', () => {
    const result = calculateOrderPricing(200);
    expect(result.subtotal).toBe(200);
    expect(result.discountAmount).toBe(0);
    expect(result.shippingAmount).toBe(99);
    expect(result.taxAmount).toBe(36);
    expect(result.totalAmount).toBe(335);
    expect(result.freeShippingRemaining).toBe(300);
  });

  it('unlocks free shipping at or above ₹500', () => {
    const result = calculateOrderPricing(600);
    expect(result.shippingAmount).toBe(0);
    expect(result.taxAmount).toBe(108);
    expect(result.totalAmount).toBe(708);
    expect(result.freeShippingRemaining).toBe(0);
  });

  it('caps percentage coupon discounts at maxDiscountAmount', () => {
    const discount = calculateCouponDiscount(5000, {
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 300,
      maxDiscountAmount: 250
    });
    expect(discount).toBe(250);
  });

  it('returns 0 discount if subtotal is below minOrderAmount', () => {
    const discount = calculateCouponDiscount(250, {
      discountType: 'FIXED',
      discountValue: 150,
      minOrderAmount: 500,
      maxDiscountAmount: null
    });
    expect(discount).toBe(0);
  });
});

describe('Razorpay Cryptographic Signature Verification', () => {
  it('verifies valid HMAC-SHA256 payment signatures and rejects tampered signatures', () => {
    const orderId = 'order_test_abc123';
    const paymentId = 'pay_test_xyz789';
    const validSig = signTestRazorpayPayment(orderId, paymentId);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: 'tampered_signature_0000000000000000000000000000000000000000000000'
      })
    ).toBe(false);
  });

  it('verifies webhook HMAC signature against raw payload', () => {
    const rawBody = JSON.stringify({ event: 'payment.captured', payload: {} });
    const sig = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET || env.RAZORPAY_KEY_SECRET)
      .update(rawBody)
      .digest('hex');

    expect(verifyRazorpayWebhookSignature(rawBody, sig)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody, 'bad_signature')).toBe(false);
  });
});
