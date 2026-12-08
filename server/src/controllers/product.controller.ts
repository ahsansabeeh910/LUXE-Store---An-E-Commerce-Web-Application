import type { NextFunction, Request, Response } from 'express';
import { productService } from '../services/product.service.js';
import type { ProductFilterParams } from '../repositories/product.repository.js';

export const productController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = req.query as unknown as ProductFilterParams;
      const result = await productService.list(query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async facets(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await productService.getFacets();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async suggestions(req: Request, res: Response, next: NextFunction) {
    try {
      const q = String(req.query.q ?? '');
      const data = await productService.suggestions(q);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.getById(String(req.params.id));
      res.json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  },

  async getBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.getBySlug(String(req.params.slug));
      res.json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.create(req.body);
      res.status(201).json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.update(String(req.params.id), req.body);
      res.json({ success: true, data: product });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await productService.remove(String(req.params.id));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async updateInventory(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await productService.updateVariantInventory(
        String(req.params.variantId),
        req.body.quantity,
        req.body.lowStockThreshold
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
};
