import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validate } from '../middleware/validate.middleware.js';

const router = Router();

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address')
});

router.post(
  '/subscribe',
  validate({ body: subscribeSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const record = await prisma.newsletterSubscriber.upsert({
        where: { email: req.body.email },
        update: {},
        create: { email: req.body.email }
      });
      res.status(201).json({
        success: true,
        data: { email: record.email, subscribed: true }
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
