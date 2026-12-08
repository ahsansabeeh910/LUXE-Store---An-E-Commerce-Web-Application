import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

const server = app.listen(env.PORT, () => {
  console.log(`[LUXE API] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  console.log(`[LUXE API] Swagger docs at http://localhost:${env.PORT}/api/docs`);
});

async function shutdown(signal: string) {
  console.log(`\n[LUXE API] Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
