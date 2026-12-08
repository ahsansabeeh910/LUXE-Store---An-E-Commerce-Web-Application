import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isVercel = process.env.VERCEL === '1';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  DATABASE_URL: isVercel
    ? z.string().optional().default('')
    : z.string().min(1, 'DATABASE_URL is required'),
  JWT_ACCESS_SECRET: isVercel
    ? z.string().optional().default('')
    : z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: isVercel
    ? z.string().optional().default('')
    : z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().optional().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default('LUXE Store <concierge@luxestore.example>'),
  REDIS_URL: z.string().optional().default('')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[ENV] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;

export const missingDeploymentEnvVars: string[] = [];
if (!env.DATABASE_URL) missingDeploymentEnvVars.push('DATABASE_URL');
if (env.JWT_ACCESS_SECRET.length < 16) missingDeploymentEnvVars.push('JWT_ACCESS_SECRET');
if (env.JWT_REFRESH_SECRET.length < 16) missingDeploymentEnvVars.push('JWT_REFRESH_SECRET');
