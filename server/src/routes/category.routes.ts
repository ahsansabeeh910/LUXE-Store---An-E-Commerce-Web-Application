import { Router, type NextFunction, type Request, type Response } from 'express';
import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { authenticate, requireRoles } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createCategorySchema } from '../validators/product.validator.js';
import { NotFoundError } from '../utils/errors.js';
import { appCache } from '../utils/cache.js';

const router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cacheKey = 'categories:list';
    const cached = appCache.get(cacheKey);
    if (cached) {
      res.json({ success: true, data: cached });
      return;
    }

    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { products: { where: { isActive: true } } }
        }
      }
    });

    const formatted = categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: c.imageUrl,
      displayOrder: c.displayOrder,
      productCount: c._count.products
    }));

    appCache.set(cacheKey, formatted, 60_000);
    res.json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: { select: { products: { where: { isActive: true } } } }
      }
    });
    if (!category) throw new NotFoundError('Category not found');
    res.json({
      success: true,
      data: { ...category, productCount: category._count.products }
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  authenticate,
  requireRoles(RoleName.ADMIN),
  validate({ body: createCategorySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await prisma.category.create({ data: req.body });
      appCache.invalidatePrefix('categories:');
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  authenticate,
  requireRoles(RoleName.ADMIN),
  validate({ body: createCategorySchema.partial() }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await prisma.category.update({
        where: { id: String(req.params.id) },
        data: req.body
      });
      appCache.invalidatePrefix('categories:');
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  requireRoles(RoleName.ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.category.delete({ where: { id: String(req.params.id) } });
      appCache.invalidatePrefix('categories:');
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
