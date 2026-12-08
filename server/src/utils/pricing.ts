import type { DiscountType } from '@prisma/client';

export const FREE_SHIPPING_THRESHOLD = 500;
export const STANDARD_SHIPPING_FEE = 99;
export const GST_RATE = 0.18;

export interface CouponCandidate {
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
}

export interface OrderPricingBreakdown {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  shippingAmount: number;
  totalAmount: number;
  freeShippingRemaining: number;
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateCouponDiscount(subtotal: number, coupon: CouponCandidate | null): number {
  if (!coupon || subtotal <= 0) return 0;
  if (subtotal < coupon.minOrderAmount) return 0;

  let discount =
    coupon.discountType === 'PERCENTAGE'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscountAmount !== null && discount > coupon.maxDiscountAmount) {
    discount = coupon.maxDiscountAmount;
  }

  return roundMoney(Math.min(discount, subtotal));
}

export function calculateOrderPricing(
  subtotalInput: number,
  coupon: CouponCandidate | null = null
): OrderPricingBreakdown {
  const subtotal = roundMoney(Math.max(0, subtotalInput));
  const discountAmount = calculateCouponDiscount(subtotal, coupon);
  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const taxAmount = roundMoney(taxableAmount * GST_RATE);
  const shippingAmount = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = roundMoney(taxableAmount + taxAmount + shippingAmount);
  const freeShippingRemaining =
    subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : roundMoney(FREE_SHIPPING_THRESHOLD - subtotal);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    shippingAmount,
    totalAmount,
    freeShippingRemaining
  };
}
