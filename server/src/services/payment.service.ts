import crypto from 'node:crypto';
import { OrderStatus, PaymentAttemptStatus, PaymentProvider, PaymentStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import {
  getRazorpayClient,
  isLiveRazorpayConfigured,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature
} from '../config/razorpay.js';
import { BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from '../utils/errors.js';
import { sendEmail } from '../config/mailer.js';

export const paymentService = {
  async createPaymentOrder(orderId: string, userId: string, idempotencyKey?: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true }
    });

    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== userId) throw new ForbiddenError('Cannot initiate payment for another user order');
    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestError('Cannot pay for a cancelled order');
    }
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestError('Order is already paid');
    }

    if (idempotencyKey) {
      const existingByKey = await prisma.payment.findUnique({ where: { idempotencyKey } });
      if (existingByKey && existingByKey.orderId === order.id) {
        return {
          paymentId: existingByKey.id,
          razorpayOrderId: existingByKey.providerOrderId,
          amount: Math.round(Number(existingByKey.amount) * 100),
          currency: existingByKey.currency,
          keyId: env.RAZORPAY_KEY_ID,
          mode: isLiveRazorpayConfigured ? 'live-razorpay' : 'test-sandbox',
          orderNumber: order.orderNumber
        };
      }
    }

    const amountPaise = Math.round(Number(order.totalAmount) * 100);
    let providerOrderId: string;
    let rawPayload: Record<string, unknown> = {};

    const client = getRazorpayClient();
    if (client) {
      const rzpOrder = await client.orders.create({
        amount: amountPaise,
        currency: order.currency,
        receipt: order.orderNumber,
        notes: { orderId: order.id, userId }
      });
      providerOrderId = rzpOrder.id;
      rawPayload = rzpOrder as unknown as Record<string, unknown>;
    } else {
      // Deterministic test-mode Razorpay order ID (HMAC verification still cryptographically enforced!)
      providerOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
      rawPayload = {
        id: providerOrderId,
        amount: amountPaise,
        currency: order.currency,
        receipt: order.orderNumber,
        mode: 'test-sandbox'
      };
    }

    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: PaymentProvider.RAZORPAY,
        providerOrderId,
        amount: order.totalAmount,
        currency: order.currency,
        status: PaymentAttemptStatus.CREATED,
        idempotencyKey: idempotencyKey || null,
        rawPayload: rawPayload as Prisma.InputJsonValue
      }
    });

    return {
      paymentId: payment.id,
      razorpayOrderId: providerOrderId,
      amount: amountPaise,
      currency: order.currency,
      keyId: env.RAZORPAY_KEY_ID,
      mode: isLiveRazorpayConfigured ? 'live-razorpay' : 'test-sandbox',
      orderNumber: order.orderNumber
    };
  },

  async verifyPayment(input: {
    userId: string;
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    const order = await prisma.order.findUnique({ where: { id: input.orderId } });
    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== input.userId) {
      throw new ForbiddenError('Cannot verify payment for another user order');
    }

    const payment = await prisma.payment.findUnique({
      where: { providerOrderId: input.razorpayOrderId }
    });
    if (!payment || payment.orderId !== order.id) {
      throw new NotFoundError('Payment order reference does not match this order');
    }

    // Idempotent return if already captured
    if (payment.status === PaymentAttemptStatus.CAPTURED && order.paymentStatus === PaymentStatus.PAID) {
      return {
        verified: true,
        alreadyProcessed: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentStatus: order.paymentStatus,
        orderStatus: order.status
      };
    }

    const isSignatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      razorpaySignature: input.razorpaySignature
    });

    if (!isSignatureValid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentAttemptStatus.FAILED }
      });
      throw new BadRequestError('Invalid payment signature verification failed');
    }

    const [updatedOrder] = await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.PAID,
          status: order.status === OrderStatus.PENDING ? OrderStatus.CONFIRMED : order.status
        }
      }),
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerPaymentId: input.razorpayPaymentId,
          signature: input.razorpaySignature,
          status: PaymentAttemptStatus.CAPTURED
        }
      })
    ]);

    const user = await prisma.user.findUnique({
      where: { id: order.userId },
      select: { email: true, firstName: true }
    });
    if (user) {
      void sendEmail({
        to: user.email,
        subject: `Payment Confirmed for ${order.orderNumber} — LUXE Store`,
        html: `<h2>Payment Confirmed</h2><p>Hi ${user.firstName}, payment for order <strong>${order.orderNumber}</strong> (₹${Number(order.totalAmount).toFixed(2)}) is verified and confirmed.</p>`
      });
    }

    return {
      verified: true,
      alreadyProcessed: false,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      paymentStatus: updatedOrder.paymentStatus,
      orderStatus: updatedOrder.status
    };
  },

  async handleWebhook(rawBody: string | Buffer, signature: string | undefined, payload: Record<string, unknown>) {
    const valid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!valid) {
      throw new UnauthorizedError('Invalid Razorpay webhook signature');
    }

    const event = String(payload.event ?? '');
    const paymentEntity = (
      (payload.payload as Record<string, unknown> | undefined)?.payment as
        | { entity?: Record<string, unknown> }
        | undefined
    )?.entity;

    if (!paymentEntity) {
      return { handled: false, event };
    }

    const providerOrderId = String(paymentEntity.order_id ?? '');
    const providerPaymentId = String(paymentEntity.id ?? '');

    if (!providerOrderId) {
      return { handled: false, event };
    }

    const payment = await prisma.payment.findUnique({
      where: { providerOrderId },
      include: { order: true }
    });
    if (!payment) {
      return { handled: false, event, reason: 'payment_not_found' };
    }

    if (event === 'payment.captured') {
      // Idempotent guard for duplicate webhooks
      if (payment.status === PaymentAttemptStatus.CAPTURED) {
        return { handled: true, duplicate: true, event };
      }

      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            providerPaymentId: providerPaymentId || payment.providerPaymentId,
            status: PaymentAttemptStatus.CAPTURED,
            rawPayload: payload as Prisma.InputJsonValue
          }
        }),
        prisma.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: PaymentStatus.PAID,
            status:
              payment.order.status === OrderStatus.PENDING
                ? OrderStatus.CONFIRMED
                : payment.order.status
          }
        })
      ]);
      return { handled: true, duplicate: false, event };
    }

    if (event === 'payment.failed') {
      if (payment.status === PaymentAttemptStatus.CAPTURED) {
        return { handled: true, duplicate: true, event };
      }
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            providerPaymentId: providerPaymentId || payment.providerPaymentId,
            status: PaymentAttemptStatus.FAILED,
            rawPayload: payload as Prisma.InputJsonValue
          }
        }),
        prisma.order.update({
          where: { id: payment.orderId },
          data: { paymentStatus: PaymentStatus.FAILED }
        })
      ]);
      return { handled: true, duplicate: false, event };
    }

    return { handled: true, event };
  }
};
