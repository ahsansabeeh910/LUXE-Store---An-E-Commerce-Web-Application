import { prisma } from '../config/prisma.js';
import { NotFoundError } from '../utils/errors.js';

export const addressService = {
  listForUser(userId: string) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });
  },

  async create(
    userId: string,
    data: {
      label: string;
      fullName: string;
      phone: string;
      line1: string;
      line2?: string | null;
      city: string;
      state: string;
      postalCode: string;
      country: string;
      isDefault?: boolean;
    }
  ) {
    const existingCount = await prisma.address.count({ where: { userId } });
    const shouldBeDefault = data.isDefault || existingCount === 0;

    return prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false }
        });
      }
      return tx.address.create({
        data: {
          ...data,
          userId,
          isDefault: shouldBeDefault
        }
      });
    });
  },

  async update(
    userId: string,
    addressId: string,
    data: Partial<{
      label: string;
      fullName: string;
      phone: string;
      line1: string;
      line2: string | null;
      city: string;
      state: string;
      postalCode: string;
      country: string;
      isDefault: boolean;
    }>
  ) {
    const existing = await prisma.address.findFirst({ where: { id: addressId, userId } });
    if (!existing) throw new NotFoundError('Address not found');

    return prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false }
        });
      }
      return tx.address.update({
        where: { id: addressId },
        data
      });
    });
  },

  async remove(userId: string, addressId: string) {
    const existing = await prisma.address.findFirst({ where: { id: addressId, userId } });
    if (!existing) throw new NotFoundError('Address not found');
    await prisma.address.delete({ where: { id: addressId } });
    return { deleted: true };
  }
};
