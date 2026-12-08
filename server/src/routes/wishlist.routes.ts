import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { productInclude, serializeProduct } from '../repositories/product.repository.js';
import { NotFoundError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const addWishlistSchema = z.object({
  productId: z.string().uuid()
});

async function getWishlistResponse(userId: string) {
  const wishlist = await prisma.wishlist.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: {
      items: {
        orderBy: { createdAt: 'desc' },
        include: {
          product: { include: productInclude }
        }
      }
    }
  });

  return {
    id: wishlist.id,
    items: wishlist.items.map((item) => ({
      id: item.id,
      addedAt: item.createdAt,
      product: serializeProduct(item.product)
    }))
  };
}

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getWishlistResponse(req.user!.sub);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/items',
  validate({ body: addWishlistSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await prisma.product.findUnique({ where: { id: req.body.productId } });
      if (!product || !product.isActive) throw new NotFoundError('Product not found');

      const wishlist = await prisma.wishlist.upsert({
        where: { userId: req.user!.sub },
        update: {},
        create: { userId: req.user!.sub }
      });

      await prisma.wishlistItem.upsert({
        where: { wishlistId_productId: { wishlistId: wishlist.id, productId: product.id } },
        update: {},
        create: { wishlistId: wishlist.id, productId: product.id }
      });

      const data = await getWishlistResponse(req.user!.sub);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/items/:productId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const wishlist = await prisma.wishlist.findUnique({ where: { userId: req.user!.sub } });
    if (wishlist) {
      await prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id, productId: String(req.params.productId) }
      });
    }
    const data = await getWishlistResponse(req.user!.sub);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
