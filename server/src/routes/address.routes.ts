import { Router, type NextFunction, type Request, type Response } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { addressSchema } from '../validators/auth.validator.js';
import { addressService } from '../services/address.service.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const addresses = await addressService.listForUser(req.user!.sub);
    res.json({ success: true, data: addresses });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: addressSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const address = await addressService.create(req.user!.sub, req.body);
    res.status(201).json({ success: true, data: address });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id',
  validate({ body: addressSchema.partial() }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const address = await addressService.update(req.user!.sub, String(req.params.id), req.body);
      res.json({ success: true, data: address });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await addressService.remove(req.user!.sub, String(req.params.id));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
