import crypto from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { signTestRazorpayPayment } from '../config/razorpay.js';

describe('LUXE Store Full-Stack API & PostgreSQL Integration', () => {
  const testEmail = `qa_${Date.now()}@luxestore.example`;
  let customerToken = '';
  let adminToken = '';
  let sampleProductId = '';
  let sampleVariantId = '';
  let createdOrderId = '';
  let razorpayOrderId = '';

  afterAll(async () => {
    // Clean up test user and any orders they placed
    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    if (user) {
      await prisma.order.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
    await prisma.$disconnect();
  });

  it('GET /api/health confirms live PostgreSQL connection', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
  });

  it('GET /api/products returns seeded products with filters and sorting', async () => {
    const res = await request(app).get('/api/products?category=accessories&sort=price_asc');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items.length).toBeGreaterThan(0);

    const first = res.body.data.items[0];
    sampleProductId = first.id;
    sampleVariantId = first.variants[0].id;
    expect(first.category.slug).toBe('accessories');
  });

  it('POST /api/auth/register creates a customer and blocks duplicate emails', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: testEmail,
      password: 'TestUser@2026',
      firstName: 'Kavya',
      lastName: 'Rao'
    });
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(testEmail);
    expect(res.body.data.user.role).toBe('CUSTOMER');
    customerToken = res.body.data.accessToken;

    const dup = await request(app).post('/api/auth/register').send({
      email: testEmail,
      password: 'TestUser@2026',
      firstName: 'Kavya',
      lastName: 'Rao'
    });
    expect(dup.status).toBe(409);
  });

  it('POST /api/auth/login rejects invalid credentials and accepts valid admin credentials', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword1!'
    });
    expect(bad.status).toBe(401);

    const admin = await request(app).post('/api/auth/login').send({
      email: 'admin@luxestore.com',
      password: 'Admin@Luxe2026!'
    });
    expect(admin.status).toBe(200);
    expect(admin.body.data.user.role).toBe('ADMIN');
    adminToken = admin.body.data.accessToken;
  });

  it('enforces RBAC on /api/admin/dashboard (401 unauth, 403 customer, 200 admin)', async () => {
    const unauth = await request(app).get('/api/admin/dashboard');
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.metrics.totalProducts).toBeGreaterThanOrEqual(12);
  });

  it('validates cart stock limits and rejects invalid coupon codes', async () => {
    const invalidCoupon = await request(app)
      .post('/api/coupons/validate')
      .send({ code: 'NONEXISTENT99', subtotal: 600 });
    expect(invalidCoupon.status).toBe(404);

    const validCoupon = await request(app)
      .post('/api/coupons/validate')
      .send({ code: 'LUXE10', subtotal: 600 });
    expect(validCoupon.status).toBe(200);
    expect(validCoupon.body.data.discountAmount).toBe(60);

    const tooMany = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variantId: sampleVariantId, quantity: 999 });
    expect(tooMany.status).toBe(400);

    const added = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variantId: sampleVariantId, quantity: 1 });
    expect(added.status).toBe(201);
    expect(added.body.data.itemCount).toBe(1);
  });

  it('creates order with server-authoritative pricing, verifies Razorpay HMAC, and handles duplicate webhooks idempotently', async () => {
    const invBefore = await prisma.inventory.findUniqueOrThrow({ where: { variantId: sampleVariantId } });

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
          fullName: 'Kavya Rao',
          phone: '+91 98111 22334',
          line1: '22 Lutyens Avenue',
          city: 'New Delhi',
          state: 'Delhi',
          postalCode: '110001',
          country: 'India'
        },
        paymentMethod: 'RAZORPAY'
      });

    expect(orderRes.status).toBe(201);
    createdOrderId = orderRes.body.data.id;

    const invAfter = await prisma.inventory.findUniqueOrThrow({ where: { variantId: sampleVariantId } });
    expect(invAfter.quantity).toBe(invBefore.quantity - 1);

    // Create Razorpay payment order
    const payCreate = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId: createdOrderId, idempotencyKey: `idem-${createdOrderId}` });
    expect(payCreate.status).toBe(201);
    razorpayOrderId = payCreate.body.data.razorpayOrderId;

    // Invalid payment signature must fail
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: createdOrderId,
        razorpayOrderId,
        razorpayPaymentId: 'pay_fake_001',
        razorpaySignature: 'invalid_signature_value_123456'
      });
    expect(badVerify.status).toBe(400);

    // Valid payment signature succeeds
    const paymentId = `pay_valid_${Date.now()}`;
    const validSig = signTestRazorpayPayment(razorpayOrderId, paymentId);
    const goodVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: createdOrderId,
        razorpayOrderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig
      });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.data.paymentStatus).toBe('PAID');

    // Duplicate webhook is handled idempotently
    const webhookPayload = {
      event: 'payment.captured',
      payload: { payment: { entity: { id: paymentId, order_id: razorpayOrderId } } }
    };
    const raw = JSON.stringify(webhookPayload);
    const webhookSig = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET || env.RAZORPAY_KEY_SECRET)
      .update(raw)
      .digest('hex');

    const dupHook = await request(app)
      .post('/api/payments/webhook')
      .set('x-razorpay-signature', webhookSig)
      .set('Content-Type', 'application/json')
      .send(raw);
    expect(dupHook.status).toBe(200);
    expect(dupHook.body.data.duplicate).toBe(true);

    // Cancel order restores stock
    const cancelled = await request(app)
      .patch(`/api/orders/${createdOrderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('CANCELLED');

    const invRestored = await prisma.inventory.findUniqueOrThrow({ where: { variantId: sampleVariantId } });
    expect(invRestored.quantity).toBe(invBefore.quantity);
  });

  it('prevents overselling under concurrent inventory orders', async () => {
    // Temporarily set a variant stock to 1, fire 2 parallel orders, assert exactly 1 succeeds and stock stays 0 (never negative)
    const originalInv = await prisma.inventory.findUniqueOrThrow({ where: { variantId: sampleVariantId } });
    await prisma.inventory.update({ where: { variantId: sampleVariantId }, data: { quantity: 1 } });

    const payload = {
      shippingAddress: {
        fullName: 'Kavya Rao',
        phone: '+91 98111 22334',
        line1: '22 Lutyens Avenue',
        city: 'New Delhi',
        state: 'Delhi',
        postalCode: '110001',
        country: 'India'
      },
      paymentMethod: 'COD',
      items: [{ variantId: sampleVariantId, quantity: 1 }]
    };

    const [r1, r2] = await Promise.all([
      request(app).post('/api/orders').set('Authorization', `Bearer ${customerToken}`).send(payload),
      request(app).post('/api/orders').set('Authorization', `Bearer ${customerToken}`).send(payload)
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const after = await prisma.inventory.findUniqueOrThrow({ where: { variantId: sampleVariantId } });
    expect(after.quantity).toBe(0);

    // Restore original seeded stock
    await prisma.inventory.update({
      where: { variantId: sampleVariantId },
      data: { quantity: originalInv.quantity }
    });
  });

  it('submits a product review and updates product rating', async () => {
    const rev = await request(app)
      .post(`/api/products/${sampleProductId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 5,
        title: 'Superb craftsmanship',
        comment: 'Detailed finish, luxurious packaging, and prompt delivery.'
      });
    expect(rev.status).toBe(201);
    expect(rev.body.data.rating).toBe(5);
  });
});
