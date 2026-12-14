import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";

// Next.js can load separate constructors for the same generated schema.
const clientVersion = process.env.NODE_ENV === "development"
  ? createHash("sha256").update(readFileSync(resolve("app/generated/prisma/internal/class.ts"))).digest("hex")
  : "production";

const globalDb = globalThis as typeof globalThis & {
  sewaDatabases?: Map<string, PrismaClient>;
};

export function db(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  let protocol: string | undefined;
  try { protocol = connectionString && new URL(connectionString).protocol; } catch { /* Handled below. */ }
  if (!connectionString || (protocol !== "postgresql:" && protocol !== "postgres:")) {
    throw new Error("DATABASE_URL must point to PostgreSQL.");
  }

  const clients = globalDb.sewaDatabases ??= new Map<string, PrismaClient>();
  const key = JSON.stringify([connectionString, clientVersion]);
  const existing = clients.get(key);
  if (existing) return existing;

  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 4000 }) });
  clients.set(key, client);
  return client;
}
