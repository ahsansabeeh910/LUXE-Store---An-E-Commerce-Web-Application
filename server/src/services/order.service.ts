import crypto from 'node:crypto';
import { OrderStatus, PaymentProvider, PaymentStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { calculateOrderPricing, roundMoney } from '../utils/pricing.js';
import { couponService } from './coupon.service.js';
import { sendEmail } from '../config/mailer.js';
import { appCache } from '../utils/cache.js';

export interface ShippingAddressInput {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CreateOrderInput {
  addressId?: string;
  shippingAddress?: ShippingAddressInput;
  couponCode?: string;
  notes?: string;
  paymentMethod?: PaymentProvider;
  items?: { variantId: string; quantity: number }[];
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `LX-${year}-${suffix}`;
}

function serializeOrder(order: Prisma.OrderGetPayload<{ include: { items: true; payments: true } }>) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discountAmount),
    taxAmount: Number(order.taxAmount),
    shippingAmount: Number(order.shippingAmount),
    totalAmount: Number(order.totalAmount),
    couponCode: order.couponCode,
    shippingAddress: order.shippingAddress,
    notes: order.notes,
    trackingNumber: order.trackingNumber,
    cancelledAt: order.cancelledAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      lineTotal: Number(item.lineTotal)
    })),
    payments: order.payments.map((p) => ({
      id: p.id,
      provider: p.provider,
      providerOrderId: p.providerOrderId,
      providerPaymentId: p.providerPaymentId,
      amount: Number(p.amount),
      currency: p.currency,
      status: p.status,
      createdAt: p.createdAt
    }))
  };
}

export const orderService = {
  async createOrder(userId: string, input: CreateOrderInput) {
    // 1. Resolve shipping address
    let shippingAddress: ShippingAddressInput;
    if (input.addressId) {
      const addr = await prisma.address.findFirst({ where: { id: input.addressId, userId } });
      if (!addr) throw new NotFoundError('Selected shipping address not found');
      shippingAddress = {
        fullName: addr.fullName,
        phone: addr.phone,
        line1: addr.line1,
        line2: addr.line2,
        city: addr.city,
        state: addr.state,
        postalCode: addr.postalCode,
        country: addr.country
      };
    } else if (input.shippingAddress) {
      shippingAddress = input.shippingAddress;
    } else {
      throw new BadRequestError('A shipping address is required to place an order');
    }

    // 2. Resolve items either from explicit payload or authenticated user's DB cart
    let requestedItems = input.items;
    let clearUserCart = false;

    if (!requestedItems || requestedItems.length === 0) {
      const cart = await prisma.cart.findUnique({
        where: { userId },
        include: { items: true }
      });
      if (!cart || cart.items.length === 0) {
        throw new BadRequestError('Your shopping bag is empty');
      }
      requestedItems = cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }));
      clearUserCart = true;
    }

    // Aggregate duplicate variantIds if provided in payload
    const qtyByVariant = new Map<string, number>();
    for (const item of requestedItems) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 20) {
        throw new BadRequestError('Each item quantity must be between 1 and 20');
      }
      qtyByVariant.set(item.variantId, (qtyByVariant.get(item.variantId) ?? 0) + item.quantity);
    }

    const variantIds = Array.from(qtyByVariant.keys());

    // 3. Atomic transaction: validate live DB prices, lock/decrement inventory, apply coupon, create order
    const createdOrder = await prisma.$transaction(async (tx) => {
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds }, isActive: true },
        include: {
          inventory: true,
          product: {
            include: {
              images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 }
            }
          }
        }
      });

      if (variants.length !== variantIds.length) {
        throw new BadRequestError('One or more selected product variants are no longer available');
      }

      const lineItems: {
        productId: string;
        variantId: string;
        productName: string;
        brand: string;
        sku: string;
        size: string;
        color: string;
        imageUrl: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }[] = [];

      let subtotal = 0;

      for (const variant of variants) {
        if (!variant.product.isActive) {
          throw new BadRequestError(`${variant.product.name} is no longer available`);
        }

        const qty = qtyByVariant.get(variant.id)!;

        // Atomic conditional decrement prevents race-condition overselling
        const updated = await tx.inventory.updateMany({
          where: {
            variantId: variant.id,
            quantity: { gte: qty }
          },
          data: {
            quantity: { decrement: qty }
          }
        });

        if (updated.count === 0) {
          throw new ConflictError(
            `Insufficient stock for ${variant.product.name} (${variant.size} / ${variant.color})`
          );
        }

        const unitPrice =
          variant.priceOverride !== null
            ? Number(variant.priceOverride)
            : Number(variant.product.price);
        const lineTotal = roundMoney(unitPrice * qty);
        subtotal = roundMoney(subtotal + lineTotal);

        lineItems.push({
          productId: variant.productId,
          variantId: variant.id,
          productName: variant.product.name,
          brand: variant.product.brand,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          imageUrl: variant.product.images[0]?.url ?? '',
          unitPrice,
          quantity: qty,
          lineTotal
        });
      }

      // Server-side coupon verification & redemption tracking
      let couponRecord: {
        id: string;
        code: string;
        discountType: 'PERCENTAGE' | 'FIXED';
        discountValue: number;
        minOrderAmount: number;
        maxDiscountAmount: number | null;
      } | null = null;

      if (input.couponCode && input.couponCode.trim().length > 0) {
        const validated = await couponService.validateCode(input.couponCode, subtotal);
        couponRecord = validated.coupon;

        const incResult = await tx.coupon.updateMany({
          where: {
            id: couponRecord.id,
            isActive: true,
            ...(await tx.coupon
              .findUnique({ where: { id: couponRecord.id }, select: { usageLimit: true } })
              .then((c) => (c?.usageLimit !== null && c?.usageLimit !== undefined ? { usedCount: { lt: c.usageLimit } } : {})))
          },
          data: { usedCount: { increment: 1 } }
        });

        if (incResult.count === 0) {
          throw new ConflictError('Coupon usage limit was just reached');
        }
      }

      const pricing = calculateOrderPricing(subtotal, couponRecord);
      const isCod = input.paymentMethod === PaymentProvider.COD;

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          status: isCod ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          subtotal: pricing.subtotal,
          discountAmount: pricing.discountAmount,
          taxAmount: pricing.taxAmount,
          shippingAmount: pricing.shippingAmount,
          totalAmount: pricing.totalAmount,
          couponId: couponRecord?.id ?? null,
          couponCode: couponRecord?.code ?? null,
          shippingAddress: shippingAddress as unknown as Prisma.InputJsonValue,
          notes: input.notes?.trim() || null,
          items: {
            create: lineItems
          },
          ...(isCod
            ? {
                payments: {
                  create: {
                    provider: PaymentProvider.COD,
                    amount: pricing.totalAmount,
                    currency: 'INR',
                    status: 'AUTHORIZED'
                  }
                }
              }
            : {})
        },
        include: { items: true, payments: true }
      });

      if (couponRecord && pricing.discountAmount > 0) {
        await tx.couponRedemption.create({
          data: {
            couponId: couponRecord.id,
            userId,
            orderId: order.id,
            discountApplied: pricing.discountAmount
          }
        });
      }

      if (clearUserCart) {
        const userCart = await tx.cart.findUnique({ where: { userId } });
        if (userCart) {
          await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
        }
      }

      return order;
    });

    appCache.invalidatePrefix('products:');

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, firstName: true } });
    if (user) {
      void sendEmail({
        to: user.email,
        subject: `Order ${createdOrder.orderNumber} Received — LUXE Store`,
        html: `<h2>Thank you, ${user.firstName}</h2><p>Your order <strong>${createdOrder.orderNumber}</strong> for ₹${Number(createdOrder.totalAmount).toFixed(2)} has been created.</p>`
      });
    }

    return serializeOrder(createdOrder);
  },

  async listUserOrders(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        include: { items: true, payments: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.order.count({ where: { userId } })
    ]);

    return {
      items: orders.map(serializeOrder),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit))
    };
  },

  async getOrderById(orderId: string, requesterId: string, isAdmin: boolean) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: true }
    });
    if (!order) throw new NotFoundError('Order not found');
    if (!isAdmin && order.userId !== requesterId) {
      throw new ForbiddenError('You are not authorized to view this order');
    }
    return serializeOrder(order);
  },

  async cancelOrder(orderId: string, requesterId: string, isAdmin: boolean) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: true }
    });
    if (!order) throw new NotFoundError('Order not found');
    if (!isAdmin && order.userId !== requesterId) {
      throw new ForbiddenError('You are not authorized to cancel this order');
    }
    if (order.status === OrderStatus.CANCELLED) {
      return serializeOrder(order);
    }
    if (order.status === OrderStatus.SHIPPED || order.status === OrderStatus.DELIVERED) {
      throw new BadRequestError('Orders that have already shipped or been delivered cannot be cancelled');
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Restore inventory for every cancelled item
      for (const item of order.items) {
        await tx.inventory.updateMany({
          where: { variantId: item.variantId },
          data: { quantity: { increment: item.quantity } }
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date()
        },
        include: { items: true, payments: true }
      });
    });

    appCache.invalidatePrefix('products:');
    return serializeOrder(updated);
  }
};
