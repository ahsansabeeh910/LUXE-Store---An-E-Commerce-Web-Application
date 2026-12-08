import EmbeddedPostgres from 'embedded-postgres';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', '.pgdata');
const port = Number(process.env.PG_PORT || 5432);
const dbName = process.env.PG_DB || 'luxe_store';

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: true,
  initdbFlags: ['-E', 'UTF8', '--no-locale'],
  onLog: () => {}
});

async function main() {
  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    console.log('[LUXE PG] Initializing local PostgreSQL 16 cluster at', dataDir);
    await pg.initialise();
  }
  console.log(`[LUXE PG] Starting PostgreSQL 16 on 127.0.0.1:${port}...`);
  await pg.start();

  try {
    await pg.createDatabase(dbName);
    console.log(`[LUXE PG] Created database "${dbName}"`);
  } catch (err) {
    const msg = String(err?.message || err);
    if (!msg.includes('already exists')) {
      console.warn('[LUXE PG] Database check:', msg);
    }
  }

  console.log(`[LUXE PG] Ready: postgresql://postgres:postgres@127.0.0.1:${port}/${dbName}`);

  const shutdown = async () => {
    console.log('\n[LUXE PG] Stopping PostgreSQL...');
    try {
      await pg.stop();
    } catch {
      // ignore
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[LUXE PG] Failed to start:', err);
  process.exit(1);
});
