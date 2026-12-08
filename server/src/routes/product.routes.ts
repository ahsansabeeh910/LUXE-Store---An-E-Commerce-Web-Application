import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { productController } from '../controllers/product.controller.js';
import { authenticate, requireRoles } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createProductSchema,
  productQuerySchema,
  updateInventorySchema,
  updateProductSchema
} from '../validators/product.validator.js';

const router = Router();

router.get('/', validate({ query: productQuerySchema }), productController.list);
router.get('/facets', productController.facets);
router.get('/suggestions', productController.suggestions);
router.get('/slug/:slug', productController.getBySlug);
router.get('/:id', productController.getById);

router.post(
  '/',
  authenticate,
  requireRoles(RoleName.ADMIN, RoleName.STAFF),
  validate({ body: createProductSchema }),
  productController.create
);

router.put(
  '/:id',
  authenticate,
  requireRoles(RoleName.ADMIN, RoleName.STAFF),
  validate({ body: updateProductSchema }),
  productController.update
);

router.patch(
  '/variants/:variantId/inventory',
  authenticate,
  requireRoles(RoleName.ADMIN, RoleName.STAFF),
  validate({ body: updateInventorySchema }),
  productController.updateInventory
);

router.delete(
  '/:id',
  authenticate,
  requireRoles(RoleName.ADMIN),
  productController.remove
);

export default router;
