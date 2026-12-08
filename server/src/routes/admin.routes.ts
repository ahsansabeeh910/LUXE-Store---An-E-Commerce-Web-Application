import { Router, type NextFunction, type Request, type Response } from 'express';
import { DiscountType, OrderStatus, PaymentStatus, RoleName } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, requireRoles } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { NotFoundError } from '../utils/errors.js';
import { appCache } from '../utils/cache.js';

const router = Router();
router.use(authenticate, requireRoles(RoleName.ADMIN));

const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  trackingNumber: z.string().trim().max(100).nullable().optional()
});

const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  description: z.string().trim().min(3).max(200),
  discountType: z.nativeEnum(DiscountType),
  discountValue: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).default(0),
  maxDiscountAmount: z.coerce.number().positive().nullable().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true)
});

router.get('/dashboard', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      revenueAgg,
      totalOrders,
      totalCustomers,
      totalProducts,
      lowStockItems,
      recentOrders,
      ordersByStatus
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } },
        _sum: { totalAmount: true }
      }),
      prisma.order.count(),
      prisma.user.count({ where: { role: { name: RoleName.CUSTOMER } } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.inventory.findMany({
        where: { quantity: { lte: 6 } },
        orderBy: { quantity: 'asc' },
        take: 10,
        include: {
          variant: {
            include: {
              product: { select: { id: true, name: true, brand: true, slug: true } }
            }
          }
        }
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          _count: { select: { items: true } }
        }
      }),
      prisma.order.groupBy({
        by: ['status'],
        _count: { id: true }
      })
    ]);

    res.json({
      success: true,
      data: {
        metrics: {
          totalRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
          totalOrders,
          totalCustomers,
          totalProducts,
          lowStockCount: lowStockItems.length
        },
        ordersByStatus: ordersByStatus.map((row) => ({
          status: row.status,
          count: row._count.id
        })),
        lowStockItems: lowStockItems.map((inv) => ({
          variantId: inv.variantId,
          sku: inv.variant.sku,
          size: inv.variant.size,
          color: inv.variant.color,
          quantity: inv.quantity,
          lowStockThreshold: inv.lowStockThreshold,
          product: inv.variant.product
        })),
        recentOrders: recentOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: `${o.user.firstName} ${o.user.lastName}`,
          customerEmail: o.user.email,
          status: o.status,
          paymentStatus: o.paymentStatus,
          totalAmount: Number(o.totalAmount),
          itemCount: o._count.items,
          createdAt: o.createdAt
        }))
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.order.findMany({
      where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } },
      include: {
        items: {
          include: {
            product: {
              include: { category: { select: { name: true } } }
            }
          }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    const categoryMap = new Map<string, { category: string; revenue: number; units: number }>();

    for (const order of orders) {
      const key = order.createdAt.toISOString().slice(0, 10);
      const dayEntry = dailyMap.get(key) ?? { date: key, revenue: 0, orders: 0 };
      dayEntry.revenue = Number((dayEntry.revenue + Number(order.totalAmount)).toFixed(2));
      dayEntry.orders += 1;
      dailyMap.set(key, dayEntry);

      for (const item of order.items) {
        const catName = item.product.category.name;
        const catEntry = categoryMap.get(catName) ?? { category: catName, revenue: 0, units: 0 };
        catEntry.revenue = Number((catEntry.revenue + Number(item.lineTotal)).toFixed(2));
        catEntry.units += item.quantity;
        categoryMap.set(catName, catEntry);
      }
    }

    res.json({
      success: true,
      data: {
        revenueSeries: Array.from(dailyMap.values()),
        categorySales: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue)
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const status = req.query.status as OrderStatus | undefined;

    const where = status ? { status } : {};
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          items: true,
          payments: true
        }
      }),
      prisma.order.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        items: orders.map((o) => ({
          ...o,
          subtotal: Number(o.subtotal),
          discountAmount: Number(o.discountAmount),
          taxAmount: Number(o.taxAmount),
          shippingAmount: Number(o.shippingAmount),
          totalAmount: Number(o.totalAmount),
          items: o.items.map((i) => ({
            ...i,
            unitPrice: Number(i.unitPrice),
            lineTotal: Number(i.lineTotal)
          }))
        })),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/orders/:id',
  validate({ body: updateOrderStatusSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await prisma.order.update({
        where: { id: String(req.params.id) },
        data: {
          status: req.body.status,
          ...(req.body.paymentStatus ? { paymentStatus: req.body.paymentStatus } : {}),
          ...(req.body.trackingNumber !== undefined ? { trackingNumber: req.body.trackingNumber } : {})
        }
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/users', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        role: { select: { name: true } },
        _count: { select: { orders: true, reviews: true } }
      }
    });

    res.json({
      success: true,
      data: users.map((u) => ({
        ...u,
        role: u.role.name,
        orderCount: u._count.orders,
        reviewCount: u._count.reviews
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/coupons', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({
      success: true,
      data: coupons.map((c) => ({
        ...c,
        discountValue: Number(c.discountValue),
        minOrderAmount: Number(c.minOrderAmount),
        maxDiscountAmount: c.maxDiscountAmount !== null ? Number(c.maxDiscountAmount) : null
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/coupons',
  validate({ body: createCouponSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await prisma.coupon.create({
        data: {
          ...req.body,
          expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null
        }
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/coupons/:id/toggle', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.coupon.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw new NotFoundError('Coupon not found');
    const updated = await prisma.coupon.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive }
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        product: { select: { id: true, name: true, slug: true } }
      }
    });
    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id/moderate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.review.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw new NotFoundError('Review not found');
    const updated = await prisma.review.update({
      where: { id: existing.id },
      data: { isApproved: Boolean(req.body.isApproved) }
    });
    const agg = await prisma.review.aggregate({
      where: { productId: existing.productId, isApproved: true },
      _avg: { rating: true },
      _count: { id: true }
    });
    await prisma.product.update({
      where: { id: existing.productId },
      data: {
        ratingAvg: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
        reviewCount: agg._count.id
      }
    });
    appCache.invalidatePrefix('products:');
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
