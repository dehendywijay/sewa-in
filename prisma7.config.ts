import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';
import { isAbsolute, resolve } from 'node:path';

config({ quiet: true });

function migrationUrl() {
  const source = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!source) return '';

  let url: URL;
  try { url = new URL(source); }
  catch { throw new Error('URL database PostgreSQL tidak valid. Periksa encoding kredensial di .env.'); }

  const certificate = url.searchParams.get('sslcert');
  if (certificate && !isAbsolute(certificate)) url.searchParams.set('sslcert', resolve('prisma', certificate));
  return url.toString();
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node --experimental-strip-types prisma/seed.mjs' },
  datasource: { url: migrationUrl() },
});
