// Vercel Serverless Function entrypoint for /api/*
// Mounts the compiled Express application when DATABASE_URL and JWT secrets are configured.

let cachedApp = null;

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL || !process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'BACKEND_ENV_MISSING',
        message:
          'Backend environment variables (DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET) are not configured on this deployment yet. Add them in Vercel Project Settings -> Environment Variables and redeploy.'
      }
    });
  }

  try {
    if (!cachedApp) {
      const mod = await import('../server/dist/app.js');
      cachedApp = mod.app;
    }
    return cachedApp(req, res);
  } catch (err) {
    console.error('[VERCEL API ERROR]', err);
    return res.status(500).json({
      success: false,
      error: {
        code: 'SERVERLESS_BOOT_ERROR',
        message: 'Failed to initialize LUXE API server'
      }
    });
  }
}
