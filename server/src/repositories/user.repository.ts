import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma.js';

const userPublicSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  avatarUrl: true,
  isActive: true,
  createdAt: true,
  role: {
    select: { name: true }
  }
} as const;

export const userRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: { role: true }
    });
  },

  findByIdPublic(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: userPublicSelect
    });
  },

  async createCustomer(data: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) {
    const customerRole = await prisma.role.upsert({
      where: { name: RoleName.CUSTOMER },
      update: {},
      create: { name: RoleName.CUSTOMER, description: 'Standard LUXE Store customer' }
    });

    return prisma.user.create({
      data: {
        ...data,
        roleId: customerRole.id
      },
      select: userPublicSelect
    });
  },

  updateProfile(id: string, data: { firstName?: string; lastName?: string; phone?: string | null }) {
    return prisma.user.update({
      where: { id },
      data,
      select: userPublicSelect
    });
  },

  updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({
      where: { id },
      data: { passwordHash }
    });
  }
};
