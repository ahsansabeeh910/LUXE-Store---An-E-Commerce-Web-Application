import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { paymentService } from '../services/payment.service.js';
import {
  isLiveRazorpayConfigured,
  isProductionRazorpayKey,
  signTestRazorpayPayment
} from '../config/razorpay.js';

const router = Router();

const createPaymentOrderSchema = z.object({
  orderId: z.string().uuid(),
  idempotencyKey: z.string().trim().max(120).optional()
});

const verifyPaymentSchema = z.object({
  orderId: z.string().uuid(),
  razorpayOrderId: z.string().min(4),
  razorpayPaymentId: z.string().min(4),
  razorpaySignature: z.string().min(10)
});

router.post(
  '/create-order',
  authenticate,
  validate({ body: createPaymentOrderSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await paymentService.createPaymentOrder(
        req.body.orderId,
        req.user!.sub,
        req.body.idempotencyKey || (req.headers['idempotency-key'] as string | undefined)
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/verify',
  authenticate,
  validate({ body: verifyPaymentSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await paymentService.verifyPayment({
        userId: req.user!.sub,
        ...req.body
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

// Sandbox test-mode helper — active ONLY when using demo/sandbox mode (strictly disabled for real Razorpay keys)
router.post(
  '/sandbox-authorize',
  authenticate,
  validate({
    body: z.object({
      orderId: z.string().uuid(),
      razorpayOrderId: z.string().min(4)
    })
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (isLiveRazorpayConfigured || isProductionRazorpayKey) {
        res.status(403).json({
          success: false,
          error: {
            code: 'SANDBOX_DISABLED',
            message: 'Sandbox authorization is disabled when real Razorpay keys are configured'
          }
        });
        return;
      }
      const razorpayPaymentId = `pay_test_${Date.now()}`;
      const razorpaySignature = signTestRazorpayPayment(req.body.razorpayOrderId, razorpayPaymentId);
      const result = await paymentService.verifyPayment({
        userId: req.user!.sub,
        orderId: req.body.orderId,
        razorpayOrderId: req.body.razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature
      });
      res.json({ success: true, data: { ...result, razorpayPaymentId } });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? JSON.stringify(req.body);
    const signature = req.headers['x-razorpay-signature'] as string | undefined;
    const result = await paymentService.handleWebhook(rawBody, signature, req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
