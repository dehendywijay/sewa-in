import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";

const globalDb = globalThis as typeof globalThis & {
  sewaDatabase?: { url: string; client: PrismaClient };
};

export function db() {
  const connectionString = process.env.DATABASE_URL;
  const previous = globalDb.sewaDatabase;
  if (previous && previous.url === connectionString) return previous.client;

  let protocol: string | undefined;
  try { protocol = connectionString && new URL(connectionString).protocol; } catch { /* Handled below. */ }
  if (!connectionString || (protocol !== "postgresql:" && protocol !== "postgres:")) {
    throw new Error("DATABASE_URL must point to PostgreSQL.");
  }

  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 4000 }) });
  globalDb.sewaDatabase = { url: connectionString, client };
  if (previous) void previous.client.$disconnect().catch(() => undefined);
  return client;
}
