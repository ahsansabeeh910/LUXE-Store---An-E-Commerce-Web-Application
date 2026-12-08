import { Router, type NextFunction, type Request, type Response } from 'express';
import { PaymentProvider, RoleName } from '@prisma/client';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { orderService } from '../services/order.service.js';

const router = Router();
router.use(authenticate);

const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(25),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(4).max(20),
  country: z.string().trim().min(2).max(60).default('India')
});

const createOrderSchema = z.object({
  addressId: z.string().uuid().optional(),
  shippingAddress: shippingAddressSchema.optional(),
  couponCode: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.nativeEnum(PaymentProvider).default(PaymentProvider.RAZORPAY),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.coerce.number().int().min(1).max(20)
      })
    )
    .optional()
});

router.post(
  '/',
  validate({ body: createOrderSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const order = await orderService.createOrder(req.user!.sub, req.body);
      res.status(201).json({ success: true, data: order });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const orders = await orderService.listUserOrders(req.user!.sub, page, limit);
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isAdmin = req.user!.role === RoleName.ADMIN || req.user!.role === RoleName.STAFF;
    const order = await orderService.getOrderById(String(req.params.id), req.user!.sub, isAdmin);
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isAdmin = req.user!.role === RoleName.ADMIN;
    const order = await orderService.cancelOrder(String(req.params.id), req.user!.sub, isAdmin);
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

export default router;
