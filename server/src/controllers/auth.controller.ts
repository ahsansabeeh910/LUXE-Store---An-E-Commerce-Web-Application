import type { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../utils/errors.js';

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const common = {
    httpOnly: true,
    secure: env.COOKIE_SECURE || env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/'
  };

  res.cookie('luxe_access_token', accessToken, {
    ...common,
    maxAge: 15 * 60 * 1000
  });

  res.cookie('luxe_refresh_token', refreshToken, {
    ...common,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie('luxe_access_token', { path: '/' });
  res.clearCookie('luxe_refresh_token', { path: '/' });
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip
      });
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip
      });
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.luxe_refresh_token || req.body?.refreshToken;
      if (!token) {
        throw new UnauthorizedError('Refresh token missing');
      }
      const result = await authService.refresh(token, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip
      });
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.luxe_refresh_token;
      await authService.logout(token);
      clearAuthCookies(res);
      res.json({ success: true, data: { loggedOut: true } });
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getMe(req.user!.sub);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.updateProfile(req.user!.sub, req.body);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await authService.requestPasswordReset(req.body.email);
      res.json({
        success: true,
        message: 'If an account exists for that email, a password reset link has been sent.',
        data
      });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await authService.resetPassword(req.body.token, req.body.password);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
};
