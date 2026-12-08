import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.middleware.js';
import { couponService } from '../services/coupon.service.js';

const router = Router();

const validateCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.coerce.number().min(0)
});

router.get('/active', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const coupons = await couponService.listPublicActive();
    res.json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/validate',
  validate({ body: validateCouponSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await couponService.validateCode(req.body.code, req.body.subtotal);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
