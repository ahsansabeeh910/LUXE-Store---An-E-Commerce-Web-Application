import { Router, type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { cartService } from '../services/cart.service.js';

const router = Router();

const addItemSchema = z.object({
  variantId: z.string().uuid('Valid product variantId is required'),
  quantity: z.coerce.number().int().min(1).max(20).default(1)
});

const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(20)
});

function resolveCartOwner(req: Request, res: Response) {
  if (req.user?.sub) {
    return { userId: req.user.sub };
  }
  let sessionId =
    (typeof req.headers['x-cart-session'] === 'string' && req.headers['x-cart-session']) ||
    req.cookies?.luxe_cart_session;

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    res.cookie('luxe_cart_session', sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/'
    });
  }
  return { sessionId };
}

router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cart = await cartService.getCart(resolveCartOwner(req, res));
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/items',
  optionalAuth,
  validate({ body: addItemSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cart = await cartService.addItem(
        resolveCartOwner(req, res),
        req.body.variantId,
        req.body.quantity
      );
      res.status(201).json({ success: true, data: cart });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/items/:id',
  optionalAuth,
  validate({ body: updateItemSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cart = await cartService.updateItem(
        resolveCartOwner(req, res),
        String(req.params.id),
        req.body.quantity
      );
      res.json({ success: true, data: cart });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/items/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cart = await cartService.removeItem(resolveCartOwner(req, res), String(req.params.id));
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cart = await cartService.clearCart(resolveCartOwner(req, res));
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

router.post('/merge', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sessionId =
      req.body?.sessionId ||
      (typeof req.headers['x-cart-session'] === 'string' && req.headers['x-cart-session']) ||
      req.cookies?.luxe_cart_session;
    const cart = sessionId
      ? await cartService.mergeGuestCart(req.user!.sub, sessionId)
      : await cartService.getCart({ userId: req.user!.sub });
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
});

export default router;
