import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { calculateOrderPricing, roundMoney } from '../utils/pricing.js';

export interface CartOwner {
  userId?: string;
  sessionId?: string;
}

const cartInclude = {
  items: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      variant: {
        include: {
          inventory: true,
          product: {
            include: {
              category: { select: { name: true, slug: true } },
              images: { orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }], take: 1 }
            }
          }
        }
      }
    }
  }
};

async function findOrCreateCart(owner: CartOwner) {
  if (owner.userId) {
    try {
      return await prisma.cart.upsert({
        where: { userId: owner.userId },
        update: {},
        create: { userId: owner.userId },
        include: cartInclude
      });
    } catch {
      return prisma.cart.findUniqueOrThrow({
        where: { userId: owner.userId },
        include: cartInclude
      });
    }
  }
  if (owner.sessionId) {
    try {
      return await prisma.cart.upsert({
        where: { sessionId: owner.sessionId },
        update: {},
        create: { sessionId: owner.sessionId },
        include: cartInclude
      });
    } catch {
      return prisma.cart.findUniqueOrThrow({
        where: { sessionId: owner.sessionId },
        include: cartInclude
      });
    }
  }
  throw new BadRequestError('Cart owner or session identifier is required');
}

function serializeCart(cart: Awaited<ReturnType<typeof findOrCreateCart>>) {
  const items = cart.items.map((item) => {
    const unitPrice =
      item.variant.priceOverride !== null
        ? Number(item.variant.priceOverride)
        : Number(item.variant.product.price);
    const availableStock = Math.max(
      0,
      (item.variant.inventory?.quantity ?? 0) - (item.variant.inventory?.reserved ?? 0)
    );
    return {
      id: item.id,
      variantId: item.variantId,
      productId: item.variant.productId,
      slug: item.variant.product.slug,
      name: item.variant.product.name,
      brand: item.variant.product.brand,
      category: item.variant.product.category.name,
      sku: item.variant.sku,
      size: item.variant.size,
      color: item.variant.color,
      colorHex: item.variant.colorHex,
      imageUrl: item.variant.product.images[0]?.url ?? '',
      unitPrice,
      quantity: item.quantity,
      lineTotal: roundMoney(unitPrice * item.quantity),
      availableStock
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const pricing = calculateOrderPricing(subtotal);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    id: cart.id,
    items,
    itemCount,
    summary: pricing
  };
}

export const cartService = {
  async getCart(owner: CartOwner) {
    const cart = await findOrCreateCart(owner);
    return serializeCart(cart);
  },

  async addItem(owner: CartOwner, variantId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 20) {
      throw new BadRequestError('Quantity must be an integer between 1 and 20');
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { inventory: true, product: true }
    });

    if (!variant || !variant.isActive || !variant.product.isActive) {
      throw new NotFoundError('Selected product variant is unavailable');
    }

    const available = Math.max(0, (variant.inventory?.quantity ?? 0) - (variant.inventory?.reserved ?? 0));
    const cart = await findOrCreateCart(owner);
    const existing = cart.items.find((i) => i.variantId === variantId);
    const targetQty = (existing?.quantity ?? 0) + quantity;

    if (targetQty > available) {
      throw new BadRequestError(
        available === 0
          ? 'This variant is currently out of stock'
          : `Only ${available} unit(s) available in stock`
      );
    }

    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      update: { quantity: targetQty },
      create: { cartId: cart.id, variantId, quantity }
    });

    return this.getCart(owner);
  },

  async updateItem(owner: CartOwner, itemId: string, quantity: number) {
    const cart = await findOrCreateCart(owner);
    const existing = cart.items.find((i) => i.id === itemId);
    if (!existing) throw new NotFoundError('Cart item not found');

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
      return this.getCart(owner);
    }

    if (quantity > 20) {
      throw new BadRequestError('Maximum 20 units per line item');
    }

    const available = Math.max(
      0,
      (existing.variant.inventory?.quantity ?? 0) - (existing.variant.inventory?.reserved ?? 0)
    );
    if (quantity > available) {
      throw new BadRequestError(`Only ${available} unit(s) available in stock`);
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity }
    });

    return this.getCart(owner);
  },

  async removeItem(owner: CartOwner, itemId: string) {
    const cart = await findOrCreateCart(owner);
    const existing = cart.items.find((i) => i.id === itemId);
    if (!existing) throw new NotFoundError('Cart item not found');
    await prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCart(owner);
  },

  async clearCart(owner: CartOwner) {
    const cart = await findOrCreateCart(owner);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getCart(owner);
  },

  async mergeGuestCart(userId: string, sessionId: string) {
    const guestCart = await prisma.cart.findUnique({
      where: { sessionId },
      include: { items: { include: { variant: { include: { inventory: true } } } } }
    });
    if (!guestCart || guestCart.items.length === 0) {
      return this.getCart({ userId });
    }

    const userCart = await findOrCreateCart({ userId });

    for (const item of guestCart.items) {
      const available = Math.max(
        0,
        (item.variant.inventory?.quantity ?? 0) - (item.variant.inventory?.reserved ?? 0)
      );
      if (available <= 0) continue;

      const existing = userCart.items.find((u) => u.variantId === item.variantId);
      const mergedQty = Math.min(available, (existing?.quantity ?? 0) + item.quantity, 20);

      await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
        update: { quantity: mergedQty },
        create: { cartId: userCart.id, variantId: item.variantId, quantity: mergedQty }
      });
    }

    await prisma.cart.delete({ where: { id: guestCart.id } });
    return this.getCart({ userId });
  }
};
