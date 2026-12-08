import { z } from 'zod';
import { ProductBadge } from '@prisma/client';

export const productQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  badge: z.nativeEnum(ProductBadge).optional(),
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  trending: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  inStock: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z
    .enum(['featured', 'price_asc', 'price_desc', 'rating', 'newest', 'name'])
    .default('featured'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12)
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens')
    .optional(),
  brand: z.string().trim().min(1).max(80),
  skuPrefix: z.string().trim().min(2).max(24).toUpperCase(),
  shortDescription: z.string().trim().min(5).max(300),
  description: z.string().trim().min(10).max(4000),
  price: z.coerce.number().positive(),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  badge: z.nativeEnum(ProductBadge).nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  categoryId: z.string().uuid(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        altText: z.string().trim().min(1).max(200),
        isPrimary: z.boolean().optional()
      })
    )
    .min(1),
  variants: z
    .array(
      z.object({
        sku: z.string().trim().min(2).max(60),
        size: z.string().trim().min(1).max(40).default('One Size'),
        color: z.string().trim().min(1).max(40).default('Standard'),
        colorHex: z.string().trim().max(20).optional().nullable(),
        priceOverride: z.coerce.number().positive().nullable().optional(),
        stock: z.coerce.number().int().min(0).default(10),
        lowStockThreshold: z.coerce.number().int().min(0).default(5)
      })
    )
    .min(1)
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  brand: z.string().trim().min(1).max(80).optional(),
  shortDescription: z.string().trim().min(5).max(300).optional(),
  description: z.string().trim().min(10).max(4000).optional(),
  price: z.coerce.number().positive().optional(),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  badge: z.nativeEnum(ProductBadge).nullable().optional(),
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().uuid().optional()
});

export const updateInventorySchema = z.object({
  quantity: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).optional()
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().optional(),
  displayOrder: z.coerce.number().int().min(0).default(0)
});
