import { Prisma, type ProductBadge } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export interface ProductFilterParams {
  search?: string;
  category?: string;
  brand?: string;
  badge?: ProductBadge;
  featured?: boolean;
  trending?: boolean;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort: 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'name';
  page: number;
  limit: number;
  includeInactive?: boolean;
}

export const productInclude = {
  category: {
    select: { id: true, name: true, slug: true }
  },
  images: {
    orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }]
  },
  variants: {
    where: { isActive: true },
    orderBy: { createdAt: 'asc' as const },
    include: {
      inventory: true
    }
  }
} satisfies Prisma.ProductInclude;

export type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function serializeProduct(p: ProductWithRelations) {
  const variants = p.variants.map((v) => {
    const qty = v.inventory?.quantity ?? 0;
    const reserved = v.inventory?.reserved ?? 0;
    const available = Math.max(0, qty - reserved);
    return {
      id: v.id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      price: v.priceOverride !== null ? Number(v.priceOverride) : Number(p.price),
      priceOverride: v.priceOverride !== null ? Number(v.priceOverride) : null,
      stock: qty,
      reserved,
      availableStock: available,
      lowStockThreshold: v.inventory?.lowStockThreshold ?? 5,
      inStock: available > 0
    };
  });

  const totalStock = variants.reduce((sum, v) => sum + v.availableStock, 0);

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    skuPrefix: p.skuPrefix,
    shortDescription: p.shortDescription,
    description: p.description,
    price: Number(p.price),
    compareAtPrice: p.compareAtPrice !== null ? Number(p.compareAtPrice) : null,
    badge: p.badge,
    isFeatured: p.isFeatured,
    isTrending: p.isTrending,
    isActive: p.isActive,
    ratingAvg: Number(p.ratingAvg),
    reviewCount: p.reviewCount,
    category: p.category,
    images: p.images,
    variants,
    totalStock,
    inStock: totalStock > 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt
  };
}

export const productRepository = {
  async findMany(params: ProductFilterParams) {
    const where: Prisma.ProductWhereInput = {};

    if (!params.includeInactive) {
      where.isActive = true;
    }

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { brand: { contains: params.search, mode: 'insensitive' } },
        { shortDescription: { contains: params.search, mode: 'insensitive' } },
        { category: { name: { contains: params.search, mode: 'insensitive' } } }
      ];
    }

    if (params.category && params.category.toLowerCase() !== 'all') {
      if (params.category.toLowerCase() === 'sale') {
        where.badge = 'SALE';
      } else {
        where.category = {
          OR: [
            { slug: { equals: params.category.toLowerCase(), mode: 'insensitive' } },
            { name: { equals: params.category, mode: 'insensitive' } }
          ]
        };
      }
    }

    if (params.brand) {
      where.brand = { equals: params.brand, mode: 'insensitive' };
    }

    if (params.badge) {
      where.badge = params.badge;
    }

    if (params.featured !== undefined) {
      where.isFeatured = params.featured;
    }

    if (params.trending !== undefined) {
      where.isTrending = params.trending;
    }

    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      where.price = {
        ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}),
        ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {})
      };
    }

    if (params.minRating !== undefined && params.minRating > 0) {
      where.ratingAvg = { gte: params.minRating };
    }

    if (params.inStock) {
      where.variants = {
        some: {
          isActive: true,
          inventory: {
            quantity: { gt: 0 }
          }
        }
      };
    }

    const orderByMap: Record<ProductFilterParams['sort'], Prisma.ProductOrderByWithRelationInput[]> = {
      featured: [{ isFeatured: 'desc' }, { isTrending: 'desc' }, { createdAt: 'desc' }],
      price_asc: [{ price: 'asc' }],
      price_desc: [{ price: 'desc' }],
      rating: [{ ratingAvg: 'desc' }, { reviewCount: 'desc' }],
      newest: [{ createdAt: 'desc' }],
      name: [{ name: 'asc' }]
    };

    const skip = (params.page - 1) * params.limit;

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: orderByMap[params.sort],
        skip,
        take: params.limit
      }),
      prisma.product.count({ where })
    ]);

    return {
      items: items.map(serializeProduct),
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit))
    };
  },

  async findById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: productInclude
    });
    return product ? serializeProduct(product) : null;
  },

  async findBySlug(slug: string) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: productInclude
    });
    return product ? serializeProduct(product) : null;
  },

  async findRelated(categoryId: string, excludeProductId: string, limit = 4) {
    const products = await prisma.product.findMany({
      where: {
        categoryId,
        id: { not: excludeProductId },
        isActive: true
      },
      include: productInclude,
      take: limit,
      orderBy: { ratingAvg: 'desc' }
    });
    return products.map(serializeProduct);
  },

  async findSuggestions(query: string, limit = 6) {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { brand: { contains: query, mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        price: true,
        images: { where: { isPrimary: true }, take: 1, select: { url: true } }
      },
      take: limit
    });
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      price: Number(p.price),
      imageUrl: p.images[0]?.url ?? ''
    }));
  },

  async getFacets() {
    const [brands, priceAgg, saleCount] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        select: { brand: true },
        distinct: ['brand'],
        orderBy: { brand: 'asc' }
      }),
      prisma.product.aggregate({
        where: { isActive: true },
        _min: { price: true },
        _max: { price: true },
        _count: { id: true }
      }),
      prisma.product.count({ where: { isActive: true, badge: 'SALE' } })
    ]);

    return {
      brands: brands.map((b) => b.brand),
      minPrice: Number(priceAgg._min.price ?? 0),
      maxPrice: Number(priceAgg._max.price ?? 1000),
      totalProducts: priceAgg._count.id,
      saleCount
    };
  }
};
