import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { calculateCouponDiscount } from '../utils/pricing.js';

export const couponService = {
  async validateCode(code: string, subtotal: number) {
    const normalized = code.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });

    if (!coupon || !coupon.isActive) {
      throw new NotFoundError('Coupon code is invalid or no longer active');
    }

    const now = new Date();
    if (coupon.startsAt > now) {
      throw new BadRequestError('This coupon is not active yet');
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      throw new BadRequestError('This coupon has expired');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestError('This coupon has reached its redemption limit');
    }

    const minOrder = Number(coupon.minOrderAmount);
    if (subtotal < minOrder) {
      throw new BadRequestError(`Minimum order value of ₹${minOrder} is required for ${coupon.code}`);
    }

    const discountAmount = calculateCouponDiscount(subtotal, {
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minOrderAmount: minOrder,
      maxDiscountAmount: coupon.maxDiscountAmount !== null ? Number(coupon.maxDiscountAmount) : null
    });

    return {
      coupon: {
        id: coupon.id,
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        minOrderAmount: minOrder,
        maxDiscountAmount: coupon.maxDiscountAmount !== null ? Number(coupon.maxDiscountAmount) : null
      },
      discountAmount
    };
  },

  async listPublicActive() {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
      },
      orderBy: { minOrderAmount: 'asc' }
    });
    return coupons.map((c) => ({
      id: c.id,
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: Number(c.discountValue),
      minOrderAmount: Number(c.minOrderAmount),
      maxDiscountAmount: c.maxDiscountAmount !== null ? Number(c.maxDiscountAmount) : null,
      expiresAt: c.expiresAt
    }));
  }
};
