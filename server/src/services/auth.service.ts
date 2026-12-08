import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { userRepository } from '../repositories/user.repository.js';
import {
  generateSecureToken,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../utils/jwt.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors.js';
import { sendEmail } from '../config/mailer.js';
import { env } from '../config/env.js';
import type { RoleName } from '@prisma/client';

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 6 : 12;

export interface SanitizedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: RoleName;
  createdAt: Date;
}

function formatUser(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  role: { name: RoleName };
}): SanitizedUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role.name,
    createdAt: user.createdAt
  };
}

export const authService = {
  async issueTokens(user: SanitizedUser, meta?: { userAgent?: string; ipAddress?: string }) {
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role
    });
    const refresh = signRefreshToken(user.id);

    await prisma.refreshToken.create({
      data: {
        tokenHash: sha256(refresh.token),
        userId: user.id,
        expiresAt: refresh.expiresAt,
        userAgent: meta?.userAgent?.slice(0, 250),
        ipAddress: meta?.ipAddress?.slice(0, 64)
      }
    });

    return { accessToken, refreshToken: refresh.token, refreshExpiresAt: refresh.expiresAt };
  },

  async register(
    input: { email: string; password: string; firstName: string; lastName: string; phone?: string },
    meta?: { userAgent?: string; ipAddress?: string }
  ) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const created = await userRepository.createCustomer({
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone
    });

    const user = formatUser(created);
    const tokens = await this.issueTokens(user, meta);

    void sendEmail({
      to: user.email,
      subject: 'Welcome to LUXE Store',
      html: `<h2>Welcome to LUXE, ${user.firstName}</h2><p>Your private atelier account is now active.</p>`
    });

    return { user, ...tokens };
  },

  async login(
    input: { email: string; password: string },
    meta?: { userAgent?: string; ipAddress?: string }
  ) {
    const record = await userRepository.findByEmail(input.email);
    if (!record || !record.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const valid = await bcrypt.compare(input.password, record.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = formatUser(record);
    const tokens = await this.issueTokens(user, meta);
    return { user, ...tokens };
  },

  async refresh(refreshToken: string, meta?: { userAgent?: string; ipAddress?: string }) {
    const payload = verifyRefreshToken(refreshToken);
    const tokenHash = sha256(refreshToken);

    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Refresh session expired or revoked');
    }

    const userRecord = await userRepository.findByIdPublic(payload.sub);
    if (!userRecord || !userRecord.isActive) {
      throw new UnauthorizedError('User account unavailable');
    }

    // Rotate refresh token
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() }
    });

    const user = formatUser(userRecord);
    const tokens = await this.issueTokens(user, meta);
    return { user, ...tokens };
  },

  async logout(refreshToken?: string) {
    if (!refreshToken) return;
    const tokenHash = sha256(refreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  },

  async getMe(userId: string) {
    const userRecord = await userRepository.findByIdPublic(userId);
    if (!userRecord) {
      throw new NotFoundError('User not found');
    }
    return formatUser(userRecord);
  },

  async updateProfile(userId: string, data: { firstName?: string; lastName?: string; phone?: string | null }) {
    const updated = await userRepository.updateProfile(userId, data);
    return formatUser(updated);
  },

  async requestPasswordReset(email: string) {
    const user = await userRepository.findByEmail(email);
    // Always return generic response to prevent account enumeration
    if (!user) {
      return { sent: true };
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt
      }
    });

    const resetLink = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your LUXE Store password',
      html: `<p>Hello ${user.firstName},</p><p>Reset your password within 30 minutes using this link: <a href="${resetLink}">${resetLink}</a></p>`,
      text: `Reset your password within 30 minutes: ${resetLink}`
    });

    return {
      sent: true,
      ...(env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {})
    };
  },

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = sha256(token);
    const resetRecord = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
      throw new UnauthorizedError('Password reset token is invalid or has expired');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash }
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() }
      }),
      prisma.refreshToken.updateMany({
        where: { userId: resetRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() }
      })
    ]);

    return { reset: true };
  }
};
