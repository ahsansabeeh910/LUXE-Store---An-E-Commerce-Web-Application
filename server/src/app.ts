import express, { type Request } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env, missingDeploymentEnvVars } from './config/env.js';
import { prisma } from './config/prisma.js';
import { swaggerSpec } from './config/swagger.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';
import addressRoutes from './routes/address.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/category.routes.js';
import cartRoutes from './routes/cart.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import couponRoutes from './routes/coupon.routes.js';
import orderRoutes from './routes/order.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import reviewRoutes from './routes/review.routes.js';
import adminRoutes from './routes/admin.routes.js';
import newsletterRoutes from './routes/newsletter.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  // Strict CORS (auto-allows same-origin Vercel deployments & normalizes trailing slashes)
  const allowedOrigins = new Set(
    [
      ...env.CLIENT_URL.split(','),
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
      process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : ''
    ]
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );

  app.use((req, res, next) => {
    const host = req.headers.host;
    const sameOriginHttps = host ? `https://${host}` : '';
    const sameOriginHttp = host ? `http://${host}` : '';

    cors({
      origin: (origin, callback) => {
        const normalized = origin ? origin.replace(/\/+$/, '') : '';
        if (
          !origin ||
          allowedOrigins.has(normalized) ||
          normalized === sameOriginHttps ||
          normalized === sameOriginHttp ||
          env.NODE_ENV !== 'production'
        ) {
          callback(null, true);
        } else {
          callback(new Error('Origin not permitted by CORS policy'));
        }
      },
      credentials: true
    })(req, res, next);
  });

  app.use(compression());
  app.use(cookieParser());

  // Body parsing with rawBody preservation for webhook HMAC verification & request size limits
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      }
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/api', apiLimiter);

  // Guard if deployed to Vercel before required secrets are configured
  app.use('/api', (_req, res, next) => {
    if (missingDeploymentEnvVars.length > 0) {
      res.status(503).json({
        success: false,
        error: {
          code: 'BACKEND_ENV_MISSING',
          message: `Missing required environment variables: ${missingDeploymentEnvVars.join(', ')}. Configure them in Vercel Project Settings -> Environment Variables and redeploy.`
        }
      });
      return;
    }
    next();
  });

  // Health Check
  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        success: true,
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      const e = err as { name?: string; code?: string };
      console.error('[HEALTH CHECK ERROR]', err);
      res.status(503).json({
        success: false,
        status: 'degraded',
        database: 'disconnected',
        reason: e?.code || e?.name || 'DB_CONNECTION_ERROR',
        timestamp: new Date().toISOString()
      });
    }
  });

  // OpenAPI Documentation
  app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'LUXE Store API Docs' }));

  // Domain Modules
  app.use('/api/auth', authRoutes);
  app.use('/api/addresses', addressRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/products', reviewRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/coupons', couponRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/newsletter', newsletterRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
