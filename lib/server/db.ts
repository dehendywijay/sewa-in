import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import supabaseCa from "@/prisma/supabase-ca.crt";

// Next.js can load separate constructors for the same generated schema.
const clientVersion = process.env.NODE_ENV === "development"
  ? createHash("sha256").update(readFileSync(resolve("app/generated/prisma/internal/class.ts"))).digest("hex")
  : "production";

const globalDb = globalThis as typeof globalThis & {
  sewaDatabases?: Map<string, PrismaClient>;
};

export function db(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  let url: URL | undefined;
  try { url = connectionString ? new URL(connectionString) : undefined; } catch { /* Handled below. */ }
  if (!url || (url.protocol !== "postgresql:" && url.protocol !== "postgres:")) {
    throw new Error("DATABASE_URL must point to PostgreSQL.");
  }

  const clients = globalDb.sewaDatabases ??= new Map<string, PrismaClient>();
  const key = JSON.stringify([connectionString, clientVersion]);
  const existing = clients.get(key);
  if (existing) return existing;

  const usesSupabase = /^db\.[a-z0-9]+\.supabase\.co$/.test(url.hostname) || url.hostname.endsWith(".pooler.supabase.com");
  const useBundledCa = usesSupabase && !url.searchParams.has("sslkey");
  if (useBundledCa) {
    // pg replaces the explicit TLS options when the URI contains any SSL settings.
    for (const parameter of ["ssl", "sslmode", "sslrootcert", "sslcert"]) url.searchParams.delete(parameter);
  }
  const adapter = new PrismaPg({
    connectionString: useBundledCa ? url.toString() : connectionString,
    connectionTimeoutMillis: 4000,
    ssl: useBundledCa ? { ca: supabaseCa, rejectUnauthorized: true } : undefined,
  });
  const client = new PrismaClient({ adapter });
  clients.set(key, client);
  return client;
}
