import { prisma } from '../config/prisma.js';
import {
  productInclude,
  productRepository,
  serializeProduct,
  type ProductFilterParams
} from '../repositories/product.repository.js';
import { appCache } from '../utils/cache.js';
import { NotFoundError } from '../utils/errors.js';
import type { ProductBadge } from '@prisma/client';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export const productService = {
  async list(params: ProductFilterParams) {
    const cacheKey = `products:list:${JSON.stringify(params)}`;
    const cached = appCache.get<ReturnType<typeof productRepository.findMany>>(cacheKey);
    if (cached) return cached;

    const result = await productRepository.findMany(params);
    appCache.set(cacheKey, result, 30_000);
    return result;
  },

  async getFacets() {
    const cacheKey = 'products:facets';
    const cached = appCache.get(cacheKey);
    if (cached) return cached;

    const facets = await productRepository.getFacets();
    appCache.set(cacheKey, facets, 60_000);
    return facets;
  },

  async suggestions(query: string) {
    if (!query || query.trim().length < 2) return [];
    return productRepository.findSuggestions(query.trim());
  },

  async getById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) throw new NotFoundError('Product not found');
    const related = await productRepository.findRelated(product.category.id, product.id);
    return { ...product, relatedProducts: related };
  },

  async getBySlug(slug: string) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw new NotFoundError('Product not found');
    const related = await productRepository.findRelated(product.category.id, product.id);
    return { ...product, relatedProducts: related };
  },

  async create(input: {
    name: string;
    slug?: string;
    brand: string;
    skuPrefix: string;
    shortDescription: string;
    description: string;
    price: number;
    compareAtPrice?: number | null;
    badge?: ProductBadge | null;
    isFeatured?: boolean;
    isTrending?: boolean;
    isActive?: boolean;
    categoryId: string;
    images: { url: string; altText: string; isPrimary?: boolean }[];
    variants: {
      sku: string;
      size: string;
      color: string;
      colorHex?: string | null;
      priceOverride?: number | null;
      stock: number;
      lowStockThreshold: number;
    }[];
  }) {
    const slug = input.slug || `${slugify(input.name)}-${Date.now().toString(36).slice(-4)}`;

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: input.name,
          slug,
          brand: input.brand,
          skuPrefix: input.skuPrefix,
          shortDescription: input.shortDescription,
          description: input.description,
          price: input.price,
          compareAtPrice: input.compareAtPrice ?? null,
          badge: input.badge ?? null,
          isFeatured: input.isFeatured ?? false,
          isTrending: input.isTrending ?? false,
          isActive: input.isActive ?? true,
          categoryId: input.categoryId,
          images: {
            create: input.images.map((img, idx) => ({
              url: img.url,
              altText: img.altText,
              sortOrder: idx,
              isPrimary: img.isPrimary ?? idx === 0
            }))
          }
        }
      });

      for (const v of input.variants) {
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: v.sku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex ?? null,
            priceOverride: v.priceOverride ?? null
          }
        });
        await tx.inventory.create({
          data: {
            variantId: variant.id,
            quantity: v.stock,
            reserved: 0,
            lowStockThreshold: v.lowStockThreshold
          }
        });
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: productInclude
      });
    });

    appCache.invalidatePrefix('products:');
    appCache.invalidatePrefix('categories:');
    return serializeProduct(created);
  },

  async update(
    id: string,
    data: Partial<{
      name: string;
      brand: string;
      shortDescription: string;
      description: string;
      price: number;
      compareAtPrice: number | null;
      badge: ProductBadge | null;
      isFeatured: boolean;
      isTrending: boolean;
      isActive: boolean;
      categoryId: string;
    }>
  ) {
    const updated = await prisma.product.update({
      where: { id },
      data,
      include: productInclude
    });
    appCache.invalidatePrefix('products:');
    return serializeProduct(updated);
  },

  async remove(id: string) {
    // Soft deactivate if referenced by existing orders, otherwise hard delete
    const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItemCount > 0) {
      await prisma.product.update({ where: { id }, data: { isActive: false } });
    } else {
      await prisma.product.delete({ where: { id } });
    }
    appCache.invalidatePrefix('products:');
    appCache.invalidatePrefix('categories:');
    return { deleted: true, softDeleted: orderItemCount > 0 };
  },

  async updateVariantInventory(variantId: string, quantity: number, lowStockThreshold?: number) {
    const inv = await prisma.inventory.update({
      where: { variantId },
      data: {
        quantity,
        ...(lowStockThreshold !== undefined ? { lowStockThreshold } : {})
      },
      include: {
        variant: {
          include: { product: { select: { id: true, name: true } } }
        }
      }
    });
    appCache.invalidatePrefix('products:');
    return inv;
  }
};
