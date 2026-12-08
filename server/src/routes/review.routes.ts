import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { NotFoundError } from '../utils/errors.js';
import { appCache } from '../utils/cache.js';

const router = Router();

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(10).max(1500)
});

async function recomputeProductRating(productId: string) {
  const agg = await prisma.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: { id: true }
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      ratingAvg: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
      reviewCount: agg._count.id
    }
  });
  appCache.invalidatePrefix('products:');
}

router.get('/:id/reviews', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: String(req.params.id) }, select: { id: true } });
    if (!product) throw new NotFoundError('Product not found');

    const reviews = await prisma.review.findMany({
      where: { productId: product.id, isApproved: true },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } }
      }
    });

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/reviews',
  authenticate,
  validate({ body: createReviewSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await prisma.product.findUnique({ where: { id: String(req.params.id) }, select: { id: true } });
      if (!product) throw new NotFoundError('Product not found');

      const purchasedCount = await prisma.orderItem.count({
        where: {
          productId: product.id,
          order: {
            userId: req.user!.sub,
            status: { notIn: ['CANCELLED', 'REFUNDED'] }
          }
        }
      });

      const review = await prisma.review.upsert({
        where: {
          productId_userId: { productId: product.id, userId: req.user!.sub }
        },
        update: {
          rating: req.body.rating,
          title: req.body.title,
          comment: req.body.comment,
          isVerifiedPurchase: purchasedCount > 0
        },
        create: {
          productId: product.id,
          userId: req.user!.sub,
          rating: req.body.rating,
          title: req.body.title,
          comment: req.body.comment,
          isVerifiedPurchase: purchasedCount > 0,
          isApproved: true
        },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } }
        }
      });

      await recomputeProductRating(product.id);
      res.status(201).json({ success: true, data: review });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
